const createHttpError = require("http-errors");
const Order = require("../models/orderModel");
const InventoryProduct = require("../models/inventoryProductModel");
const StockMovement = require("../models/stockMovementModel");
const Reservation = require("../models/reservationModel");
const { default: mongoose } = require("mongoose");
const logActivity = require("../utils/activityLogger");

const addOrder = async (req, res, next) => {
  try {
    let outletId = req.body.outlet || req.user.outlet;

    if (!outletId && (req.user.role === "Owner" || req.user.role === "Admin")) {
      const Outlet = require("../models/outletModel");
      const firstOutlet = await Outlet.findOne();
      if (firstOutlet) outletId = firstOutlet._id;
    }

    if (!outletId) {
      return next(createHttpError(400, "Please provide an outlet ID."));
    }

    const order = new Order({
      ...req.body,
      outlet: outletId,
      roomNumber: req.body.roomNumber || req.body.roomNo
    });

    await order.save();
    

    
    // Emit newOrder to the outlet's kitchen and owner
    if (req.app.get("io")) {
       const io = req.app.get("io");
       io.to(outletId.toString()).emit("newOrder", order);
       io.to(`${outletId.toString()}_Kitchen`).emit("newOrder", order);
    }

    await logActivity(req, 'ORDER_CREATED', `Created new order #${order._id.toString().slice(-5)}`, 'Orders');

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

    if (req.user.role !== "Owner" && req.user.role !== "Admin" && order.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to access orders from this outlet."));
    }

    res.status(200).json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

const getOrders = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === "Owner" || req.user.role === "Admin") {
      if (req.query.outletId) {
        filter.outlet = req.query.outletId;
      }
    } else {
      if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
      }
      filter.outlet = req.user.outlet;
    }

    const orders = await Order.find(filter).populate("room").sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: orders });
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

    const order = await Order.findById(id);
    if (!order) {
      return next(createHttpError(404, "Order not found!"));
    }

    if (req.user.role !== "Owner" && req.user.role !== "Admin" && order.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to update orders from this outlet."));
    }

    const prevStatus = order.orderStatus;
    
    if (req.body.appendItems && req.body.items) {
        order.items.push(...req.body.items);
        
        // Recalculate bills
        const total = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        const tax = total * 0.13;
        const totalWithTax = total + tax;
        order.bills = { total, tax, totalWithTax, discount: order.bills?.discount || 0 };
        
        // Remove appendItems so it doesn't overwrite
        delete req.body.appendItems;
        delete req.body.items;
        delete req.body.bills; // Handled
    }

    // Payment completion logic overrides
    if (req.body.orderStatus === 'Completed' || req.body.payments) {
        req.body.orderStatus = 'Completed';
        req.body.paymentStatus = 'Paid';
        req.body.completedAt = new Date();
    }

    Object.assign(order, req.body);
    await order.save();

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
        
        // 1. Inventory Deduction
        const MenuItem = require("../models/menuItemModel");
        for (const item of order.items) {
           // First try to find a MenuItem by name to check for a recipe
           const menuItem = await MenuItem.findOne({ name: item.name, outlet: order.outlet }).populate("recipe.ingredient");
           
           if (menuItem && menuItem.recipe && menuItem.recipe.length > 0) {
               // This is a recipe item (e.g. Chicken Momo)
               for (const rec of menuItem.recipe) {
                   const ingredient = rec.ingredient;
                   if (ingredient) {
                       const deductQty = rec.quantity * item.quantity;
                       ingredient.quantity -= deductQty;
                       await ingredient.save();

                       await StockMovement.create({
                           product: ingredient._id,
                           type: "OUT",
                           quantity: deductQty,
                           notes: `Recipe deduction for ${item.quantity}x ${item.name} in Order #${order._id.toString().slice(-5)}`,
                           outlet: order.outlet
                       });

                       const InventoryHistory = require("../models/inventoryHistoryModel");
                       await InventoryHistory.create({
                           product: ingredient._id,
                           user: req.user._id,
                           action: "Reduce Stock",
                           quantityChange: -deductQty,
                           notes: `Recipe deduction for Order #${order._id.toString().slice(-5)}`,
                           device: req.headers["user-agent"] || "System",
                           outlet: order.outlet
                       });

                       if (ingredient.quantity <= ingredient.minStockLevel && io) {
                           io.to(`${order.outlet.toString()}_Owner`).emit("lowStockAlert", ingredient);
                       }
                   }
               }
           } else {
               // Direct inventory item (e.g. Bottled Water)
               const invProduct = await InventoryProduct.findOne({ name: item.name, outlet: order.outlet });
               if (invProduct) {
                   invProduct.quantity -= item.quantity;
                   await invProduct.save();

                   await StockMovement.create({
                       product: invProduct._id,
                       type: "OUT",
                       quantity: item.quantity,
                       notes: `Order #${order._id.toString().slice(-5)} Completed`,
                       outlet: order.outlet
                   });
                   
                   const InventoryHistory = require("../models/inventoryHistoryModel");
                   await InventoryHistory.create({
                       product: invProduct._id,
                       user: req.user._id,
                       action: "Reduce Stock",
                       quantityChange: -item.quantity,
                       notes: `Order #${order._id.toString().slice(-5)} Completed`,
                       device: req.headers["user-agent"] || "System",
                       outlet: order.outlet
                   });

                   if (invProduct.quantity <= invProduct.minStockLevel && io) {
                       io.to(`${order.outlet.toString()}_Owner`).emit("lowStockAlert", invProduct);
                   }

                   // Automatic Out of Stock Linkage
                   if (invProduct.quantity <= 0) {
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
                activeRes.financials.restaurantCharges += order.bills.totalWithTax;
                activeRes.financials.outstanding += order.bills.totalWithTax;
                await activeRes.save();
                
                if (io) io.to(`${order.outlet.toString()}_Reception`).emit("roomBillUpdated", activeRes);
            }
        }
    }

    let actionType = 'ORDER_UPDATED';
    let actionDesc = `Updated Order #${order._id.toString().slice(-5)} status to ${req.body.orderStatus || 'Edited'}`;
    if (req.body.orderStatus === 'Cancelled') {
        actionType = 'ORDER_CANCELLED';
        actionDesc = `Cancelled Order #${order._id.toString().slice(-5)}`;
    }
    await logActivity(req, actionType, actionDesc, 'Orders');
    res.status(200).json({ success: true, message: "Order updated", data: order });
  } catch (error) {
    next(error);
  }
};

module.exports = { addOrder, getOrderById, getOrders, updateOrder };
