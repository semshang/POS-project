const createHttpError = require("http-errors");
const Order = require("../models/orderModel");
const InventoryProduct = require("../models/inventoryProductModel");
const StockMovement = require("../models/stockMovementModel");
const Reservation = require("../models/reservationModel");
const { default: mongoose } = require("mongoose");
const logActivity = require("../utils/activityLogger");
const { settleOrderPayment } = require("../services/orderPaymentService");


const Outlet = require("../models/outletModel");

const resolveOrderItems = async (items, outletId) => {
  const MenuItem = require("../models/menuItemModel");
  const InventoryProduct = require("../models/inventoryProductModel");

  const validatedItems = [];
  let serverSubtotal = 0;

  for (const item of items) {
    if (!item.name || !item.quantity || item.quantity <= 0) {
      throw createHttpError(400, `Invalid item or quantity for item: ${item.name || 'Unknown'}`);
    }

    if (item.isCustom) {
      const priceToUse = item.pricePerQuantity !== undefined ? Number(item.pricePerQuantity) : 0;
      if (!priceToUse || priceToUse <= 0) {
        throw createHttpError(400, `Custom item '${item.name}' must have a valid positive price.`);
      }
      const itemTotal = priceToUse * item.quantity;
      serverSubtotal += itemTotal;

      validatedItems.push({
        itemId: item.itemId || `custom-${Date.now()}`,
        name: item.name,
        quantity: item.quantity,
        pricePerQuantity: priceToUse,
        price: itemTotal,
        specialRequest: item.specialRequest,
        isCustom: true
      });
      continue;
    }

    let foundItem = null;
    if (item.itemId && mongoose.Types.ObjectId.isValid(item.itemId)) {
      foundItem = await MenuItem.findOne({ _id: item.itemId, outlet: outletId });
      if (!foundItem) foundItem = await InventoryProduct.findOne({ _id: item.itemId, outlet: outletId });
    }
    if (!foundItem) foundItem = await MenuItem.findOne({ name: item.name, outlet: outletId });
    if (!foundItem) foundItem = await InventoryProduct.findOne({ name: item.name, outlet: outletId });

    if (!foundItem) {
      throw createHttpError(403, `Item '${item.name}' is invalid or does not belong to your tenant.`);
    }

    // Apply the menu item's configured discount (flat Rs. amount) to the unit
    // price. The server is the source of truth for money, so the discount must
    // be subtracted here rather than trusted from the client's cart total.
    const pricePerQty = Math.max(0, (foundItem.price || 0) - (foundItem.discount || 0));
    const itemTotal = pricePerQty * item.quantity;
    serverSubtotal += itemTotal;

    validatedItems.push({
      itemId: item.itemId || foundItem._id.toString(),
      name: item.name,
      quantity: item.quantity,
      pricePerQuantity: pricePerQty,
      price: itemTotal,
      specialRequest: item.specialRequest
    });
  }

  return { validatedItems, serverSubtotal };
};

/**
 * Side effects of an order transitioning to Completed: inventory deduction
 * and Room Service billing. Extracted so both the order-update path and the
 * payment settlement path trigger the identical behavior.
 */
const applyOrderCompletionEffects = async (order, req) => {
    const io = req.app.get("io");

    // 1. Inventory Deduction
    const MenuItem = require("../models/menuItemModel");
    for (const item of order.items) {
       // First try to find a MenuItem by name to check for a recipe
       const menuItem = await MenuItem.findOne({ name: item.name, outlet: order.outlet }).populate("recipe.ingredient");

       if (menuItem && menuItem.recipe && menuItem.recipe.length > 0) {
           // This is a recipe item (e.g. Chicken Momo)
           for (const rec of menuItem.recipe) {
               const ingredientDoc = rec.ingredient;
               if (ingredientDoc) {
                   const deductQty = rec.quantity * item.quantity;

                   // ATOMIC UPDATE with floor at zero
                   const updatedIngredient = await InventoryProduct.findOneAndUpdate(
                       { _id: ingredientDoc._id, quantity: { $gte: deductQty } },
                       { $inc: { quantity: -deductQty } },
                       { new: true }
                   );

                   if (updatedIngredient) {
                       await StockMovement.create({
                           product: ingredientDoc._id,
                           type: "OUT",
                           quantity: deductQty,
                           notes: `Recipe deduction for ${item.quantity}x ${item.name} in Order #${order._id.toString().slice(-5)}`,
                           outlet: order.outlet
                       });

                       const InventoryHistory = require("../models/inventoryHistoryModel");
                       await InventoryHistory.create({
                           product: ingredientDoc._id,
                           user: req.user._id,
                           action: "Reduce Stock",
                           quantityChange: -deductQty,
                           notes: `Recipe deduction for Order #${order._id.toString().slice(-5)}`,
                           device: req.headers["user-agent"] || "System",
                           outlet: order.outlet
                       });

                       if (updatedIngredient.quantity <= updatedIngredient.minStockLevel && io) {
                           io.to(`${order.outlet.toString()}_Owner`).emit("lowStockAlert", updatedIngredient);
                       }
                   } else {
                       console.warn(`Insufficient stock for ingredient ${ingredientDoc.name} in Order #${order._id.toString().slice(-5)}`);
                   }
               }
           }
       } else {
           // Direct inventory item (e.g. Bottled Water)
           // ATOMIC UPDATE with floor at zero
           const updatedProduct = await InventoryProduct.findOneAndUpdate(
               { name: item.name, outlet: order.outlet, quantity: { $gte: item.quantity } },
               { $inc: { quantity: -item.quantity } },
               { new: true }
           );

           if (updatedProduct) {
               await StockMovement.create({
                   product: updatedProduct._id,
                   type: "OUT",
                   quantity: item.quantity,
                   notes: `Order #${order._id.toString().slice(-5)} Completed`,
                   outlet: order.outlet
               });

               const InventoryHistory = require("../models/inventoryHistoryModel");
               await InventoryHistory.create({
                   product: updatedProduct._id,
                   user: req.user._id,
                   action: "Reduce Stock",
                   quantityChange: -item.quantity,
                   notes: `Order #${order._id.toString().slice(-5)} Completed`,
                   device: req.headers["user-agent"] || "System",
                   outlet: order.outlet
               });

               if (updatedProduct.quantity <= updatedProduct.minStockLevel && io) {
                   io.to(`${order.outlet.toString()}_Owner`).emit("lowStockAlert", updatedProduct);
               }

               // Automatic Out of Stock Linkage
               if (updatedProduct.quantity <= 0) {
                   const updatedMenu = await MenuItem.findOneAndUpdate(
                       { name: item.name, outlet: order.outlet },
                       { isAvailable: false },
                       { new: true }
                   );
                   if (updatedMenu && io) {
                       io.to(order.outlet.toString()).emit("menuItemUpdated", updatedMenu);
                   }
               }
           }
       }
    }

    // 2. Room Service Billing Integration
    if (order.orderType === "Room Service" && order.paymentMethod === "Room Bill" && order.room) {
        const activeRes = await Reservation.findOne({
            room: order.room,
            status: { $in: ["Checked-in", "Confirmed"] }
        });
        if (activeRes) {
            // ATOMIC UPDATE
            const updatedRes = await Reservation.findOneAndUpdate(
                { _id: activeRes._id },
                {
                    $inc: {
                        "financials.restaurantCharges": order.bills.totalWithTax,
                        "financials.outstanding": order.bills.totalWithTax
                    }
                },
                { new: true }
            );

            if (io && updatedRes) io.to(`${order.outlet.toString()}_Reception`).emit("roomBillUpdated", updatedRes);
        }
    }
};

const addOrder = async (req, res, next) => {
  try {
    let outletId = req.user.outlet;

    if (!outletId) {
      return next(createHttpError(403, "User is not assigned to any tenant/outlet."));
    }

    const outletDoc = await Outlet.findById(outletId);
    if (!outletDoc) {
      return next(createHttpError(404, "Outlet not found."));
    }

    const vatRate = (outletDoc.taxProfile?.vat || 0) / 100;
    const serviceChargeRate = (outletDoc.taxProfile?.serviceCharge || 0) / 100;
    const combinedTaxRate = vatRate + serviceChargeRate;

    if (req.body.clientRequestId) {
      const existingOrder = await Order.findOne({
        outlet: outletId,
        clientRequestId: req.body.clientRequestId
      });
      if (existingOrder) {
        return res.status(200).json({
          success: true,
          message: "Order already exists (idempotent)",
          data: existingOrder
        });
      }
    }

    if (req.body.room) {
      const Room = require("../models/roomModel");
      const roomDoc = await Room.findById(req.body.room);
      if (!roomDoc) {
        return next(createHttpError(400, "Invalid room ID."));
      }
      if (roomDoc.outlet.toString() !== outletId.toString()) {
        return next(createHttpError(403, "Room does not belong to your tenant."));
      }
    }

    if (!req.body.items || !Array.isArray(req.body.items) || req.body.items.length === 0) {
      return next(createHttpError(400, "Order must contain at least one item."));
    }

    let validatedItems, serverSubtotal;
    try {
      const result = await resolveOrderItems(req.body.items, outletId);
      validatedItems = result.validatedItems;
      serverSubtotal = result.serverSubtotal;
    } catch (e) {
      return next(e);
    }

    req.body.items = validatedItems;

    let discount = req.body.bills?.discount || 0;
    // Cap discount to not exceed subtotal
    discount = Math.min(discount, serverSubtotal);

    const taxableAmount = Math.max(0, serverSubtotal - discount);
    const tax = Math.round((taxableAmount * combinedTaxRate) * 100) / 100;
    const totalWithTax = Math.round((taxableAmount + tax) * 100) / 100;

    req.body.bills = {
      total: Math.round(serverSubtotal * 100) / 100,
      discount: Math.round(discount * 100) / 100,
      tax: tax,
      totalWithTax: totalWithTax
    };

    const orderData = {
      ...req.body,
      outlet: outletId
    };
    if (req.body.roomNumber) {
      orderData.roomNumber = req.body.roomNumber;
    } else if (req.body.roomNo) {
      orderData.roomNumber = req.body.roomNo;
    }
    const order = new Order(orderData);

    try {
      await order.save();
    } catch (saveError) {
      if (saveError.code === 11000 && req.body.clientRequestId) {
        const existingOrder = await Order.findOne({
          outlet: outletId,
          clientRequestId: req.body.clientRequestId
        });
        if (existingOrder) {
          return res.status(200).json({
            success: true,
            message: "Order already exists (idempotent)",
            data: existingOrder
          });
        }
      }
      throw saveError;
    }

    // Emit newOrder to the outlet's kitchen and owner
    if (req.app.get("io")) {
       const io = req.app.get("io");
       io.to(outletId.toString()).emit("newOrder", order);
       io.to(`${outletId.toString()}_Kitchen`).emit("newOrder", order);
    }

    await logActivity(req, 'ORDER_CREATED', `Created new order #${order._id.toString().slice(-5)}`, 'Orders');
    if (validatedItems.some(i => i.isCustom)) {
      await logActivity(req, 'ORDER_CREATED', `Order #${order._id.toString().slice(-5)} included a custom item`, 'Orders');
    }

    res.status(201).json({ success: true, message: "Order created!", data: order });
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(createHttpError(400, "Invalid id!"));
    }

    const order = await Order.findById(id).populate("room");
    if (!order) {
      return next(createHttpError(404, "Order not found!"));
    }

    if (order.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to access orders from this outlet."));
    }

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    const filter = {};
    if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
    }
    filter.outlet = req.user.outlet;

    const orders = await Order.find(filter)
      .populate("room")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);

    const total = await Order.countDocuments(filter);
    const pages = Math.ceil(total / limitNum);

    res.status(200).json({
      success: true,
      data: orders,
      pagination: { total, page: pageNum, pages }
    });
  } catch (error) {
    next(error);
  }
};

const updateOrder = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(createHttpError(400, "Invalid id!"));
    }

    const { updateOrderSchema } = require("../utils/validators");
    const parseResult = updateOrderSchema.safeParse(req.body);
    if (!parseResult.success) {
      return next(createHttpError(400, parseResult.error.errors.map(e => e.message).join(", ")));
    }
    req.body = parseResult.data;

    const order = await Order.findById(id);
    if (!order) {
      return next(createHttpError(404, "Order not found!"));
    }

    if (order.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to update orders from this outlet."));
    }

    const outletDoc = await Outlet.findById(order.outlet);
    const vatRate = (outletDoc?.taxProfile?.vat || 0) / 100;
    const serviceChargeRate = (outletDoc?.taxProfile?.serviceCharge || 0) / 100;
    const combinedTaxRate = vatRate + serviceChargeRate;

    // Tenant isolation: ensure outlet cannot be modified
    delete req.body.outlet;

    if (req.body.room && req.body.room !== order.room?.toString()) {
      const Room = require("../models/roomModel");
      const roomDoc = await Room.findById(req.body.room);
      if (!roomDoc || roomDoc.outlet.toString() !== req.user.outlet.toString()) {
        return next(createHttpError(403, "Room does not belong to your tenant."));
      }
    }

    const prevStatus = order.orderStatus;

    if (req.body.appendItems && req.body.items) {
        let validatedAppendedItems;
        try {
            const result = await resolveOrderItems(req.body.items, req.user.outlet);
            validatedAppendedItems = result.validatedItems;
        } catch (e) {
            return next(e);
        }

        order.items.push(...validatedAppendedItems);

        // Recalculate bills
        let total = order.items.reduce((sum, item) => sum + (item.pricePerQuantity * item.quantity), 0);
        total = Math.round(total * 100) / 100;

        let discount = order.bills?.discount || 0;
        discount = Math.min(discount, total);

        const taxableAmount = Math.max(0, total - discount);
        const tax = Math.round((taxableAmount * combinedTaxRate) * 100) / 100;
        const totalWithTax = Math.round((taxableAmount + tax) * 100) / 100;

        order.bills = { total, tax, totalWithTax, discount: Math.round(discount * 100) / 100 };

        // Remove appendItems so it doesn't overwrite
        delete req.body.appendItems;
        delete req.body.items;
        delete req.body.bills; // Handled

        if (validatedAppendedItems.some(i => i.isCustom)) {
            req._customItemAppended = true;
        }
    } else if (req.body.items) {
        let validatedItems, serverSubtotal;
        try {
            const result = await resolveOrderItems(req.body.items, req.user.outlet);
            validatedItems = result.validatedItems;
            serverSubtotal = result.serverSubtotal;
        } catch (e) {
            return next(e);
        }

        req.body.items = validatedItems;

        // Recalculate bills for replaced items
        const total = Math.round(serverSubtotal * 100) / 100;
        let discount = req.body.bills?.discount !== undefined ? req.body.bills.discount : (order.bills?.discount || 0);
        discount = Math.min(discount, total);

        const taxableAmount = Math.max(0, total - discount);
        const tax = Math.round((taxableAmount * combinedTaxRate) * 100) / 100;
        const totalWithTax = Math.round((taxableAmount + tax) * 100) / 100;

        req.body.bills = { total, tax, totalWithTax, discount: Math.round(discount * 100) / 100 };
    } else if (req.body.bills) {
        // Recalculate bills if only bills object was passed (e.g. to update discount)
        let total = order.items.reduce((sum, item) => sum + (item.pricePerQuantity * item.quantity), 0);
        total = Math.round(total * 100) / 100;

        let discount = req.body.bills.discount !== undefined ? req.body.bills.discount : (order.bills?.discount || 0);
        discount = Math.min(discount, total);

        const taxableAmount = Math.max(0, total - discount);
        const tax = Math.round((taxableAmount * combinedTaxRate) * 100) / 100;
        const totalWithTax = Math.round((taxableAmount + tax) * 100) / 100;

        req.body.bills = { total, tax, totalWithTax, discount: Math.round(discount * 100) / 100 };
    }

    // ------------------------------------------------------------------
    // Payment settlement (server-authoritative).
    // The client may REQUEST a settlement by sending a `payments` array
    // (method only — amount is ignored), but the paid amount and the
    // Paid/Completed transition are always computed and set by the server
    // through a persisted Payment record. A client-declared paymentStatus
    // is never trusted.
    // ------------------------------------------------------------------
    const paymentRequested = Array.isArray(req.body.payments) && req.body.payments.length > 0;
    let requestedMethod = null;
    if (paymentRequested) {
      requestedMethod = req.body.payments[0].method;
    }
    delete req.body.paymentStatus;
    delete req.body.payments;

    if (paymentRequested) {
      // Completion is decided by the settlement outcome, never by the
      // client payload — a failed payment must not complete the order.
      delete req.body.orderStatus;
      delete req.body.completedAt;
    } else if (req.body.orderStatus === 'Completed') {
      // Completion without a payment request (room-bill / complimentary
      // flow): the order may complete, but its payment status is NOT
      // touched here — only a real Payment record settles an order.
      req.body.completedAt = new Date();
    }

    Object.assign(order, req.body);
    await order.save();

    if (paymentRequested) {
      let settled;
      try {
        settled = await settleOrderPayment({
          order,
          method: requestedMethod,
          userId: req.user._id,
          outletId: req.user.outlet,
          clientRequestId: req.body.clientRequestId,
          app: req.app,
        });
      } catch (err) {
        // A checkout retried for an already-paid order (double-tap) returns
        // the current order instead of an error; no second payment is made.
        if (err.statusCode === 409) {
          const fresh = await Order.findById(order._id);
          return res.status(200).json({ success: true, message: "Order was already paid", data: fresh });
        }
        return next(err);
      }

      const settledObj = settled.order.toObject();
      delete settledObj._id;
      delete settledObj.__v;
      Object.assign(order, settledObj);
      if (settled.newlyCompleted) {
        await applyOrderCompletionEffects(order, req);
      }

      const payIo = req.app.get("io");
      if (payIo) {
        payIo.to(order.outlet.toString()).emit("orderUpdated", order);
        payIo.to(order.outlet.toString()).emit("paymentRecorded", settled.payment);
      }

      await logActivity(
        req,
        'PAYMENT_PROCESSED',
        `Payment of NPR ${settled.payment?.amount?.toFixed(2)} (${requestedMethod}) recorded for Order #${order._id.toString().slice(-5)}`,
        'Payments'
      );
      return res.status(200).json({ success: true, message: "Payment recorded and order completed", data: order });
    }

    const io = req.app.get("io");

    if (io) {
       io.to(order.outlet.toString()).emit("orderUpdated", order);
       if (req.body.appendItems || order.orderStatus === "In Progress" || order.orderStatus === "Pending") {
           // Also alert kitchen of the appended items
           io.to(`${order.outlet.toString()}_Kitchen`).emit("orderUpdated", order);
       }
       if (order.orderStatus === "Ready") {
           io.to(`${order.outlet.toString()}_Waiter`).emit("orderReady", order);
       }
       if (order.orderStatus === "Served") {
           io.to(`${order.outlet.toString()}_Cashier`).emit("paymentPending", order);
       }
    }

    // If newly completed, deduct inventory and handle Room Service billing
    if (prevStatus !== "Completed" && order.orderStatus === "Completed") {
        await applyOrderCompletionEffects(order, req);
    }

    let actionType = 'ORDER_UPDATED';
    let actionDesc = `Updated Order #${order._id.toString().slice(-5)} status to ${req.body.orderStatus || 'Edited'}`;
    if (req.body.orderStatus === 'Cancelled') {
        actionType = 'ORDER_CANCELLED';
        actionDesc = `Cancelled Order #${order._id.toString().slice(-5)}`;
    }
    await logActivity(req, actionType, actionDesc, 'Orders');
    if (req._customItemAppended) {
        await logActivity(req, 'ORDER_UPDATED', `Order #${order._id.toString().slice(-5)} had a custom item appended`, 'Orders');
    }
    res.status(200).json({ success: true, message: "Order updated", data: order });
  } catch (error) {
    next(error);
  }
};

const updateItemStatus = async (req, res, next) => {
  try {
    const { id, itemId } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(createHttpError(400, "Invalid order id!"));
    }

    if (!['Pending', 'Cooking', 'Ready'].includes(status)) {
      return next(createHttpError(400, "Invalid item status. Must be Pending, Cooking, or Ready."));
    }

    const order = await Order.findById(id);
    if (!order) {
      return next(createHttpError(404, "Order not found!"));
    }

    if (order.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to access orders from this outlet."));
    }

    const item = order.items.id(itemId);
    if (!item) {
      return next(createHttpError(404, "Item not found in order!"));
    }

    const previousStatus = item.status;
    item.status = status;

    let orderStatusChanged = false;

    if (status === 'Ready') {
        const allReady = order.items.every(i => i.status === 'Ready');
        if (allReady && order.orderStatus !== 'Ready' && order.orderStatus !== 'Completed') {
            order.orderStatus = 'Ready';
            orderStatusChanged = true;
        }
    } else if (status === 'Cooking' && (order.orderStatus === 'New' || order.orderStatus === 'Accepted')) {
        order.orderStatus = 'Preparing';
        orderStatusChanged = true;
    }

    await order.save();

    const io = req.app.get("io");
    if (io) {
        io.to(order.outlet.toString()).emit("orderUpdated", order);
        io.to(`${order.outlet.toString()}_Kitchen`).emit("orderItemUpdated", { orderId: order._id, itemId, status, orderStatus: order.orderStatus });

        if (orderStatusChanged && order.orderStatus === 'Ready') {
            io.to(`${order.outlet.toString()}_Waiter`).emit("orderReady", order);
        }
    }

    if (status === 'Ready' && previousStatus !== 'Ready') {
        await logActivity(req, 'ORDER_UPDATED', `Item '${item.name}' in Order #${order._id.toString().slice(-5)} is Ready`, 'Orders');
    }

    res.status(200).json({ success: true, message: "Item status updated", data: order });
  } catch (error) {
    next(error);
  }
};

module.exports = { addOrder, getOrderById, getOrders, updateOrder, updateItemStatus, applyOrderCompletionEffects };
