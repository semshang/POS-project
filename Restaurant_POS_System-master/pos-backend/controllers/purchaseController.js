const Purchase = require("../models/purchaseModel");
const InventoryProduct = require("../models/inventoryProductModel");
const StockMovement = require("../models/stockMovementModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");

const addPurchase = async (req, res, next) => {
  try {
    let outletId = req.body.outlet;
    if (req.user.role !== "Owner" && req.user.role !== "Admin") {
      outletId = req.user.outlet;
    }
    if (!outletId) return next(createHttpError(400, "Please provide an outlet ID."));

    const newPurchase = new Purchase({ ...req.body, outlet: outletId });
    await newPurchase.save();

    // If instantly received, update inventory and log movements
    if (newPurchase.status === "Received") {
      for (const item of newPurchase.items) {
        const product = await InventoryProduct.findById(item.product);
        if (product) {
          product.quantity += item.quantity;
          product.purchaseCost = item.unitCost; // Update last purchase cost
          await product.save();

          await StockMovement.create({
            product: product._id,
            type: "IN",
            quantity: item.quantity,
            notes: `Received via PO #${newPurchase.poNumber}`,
            referenceId: newPurchase._id,
            outlet: outletId
          });
        }
      }
    }

    res.status(201).json({ success: true, message: "Purchase order created!", data: newPurchase });
  } catch (error) {
    next(error);
  }
};

const getPurchases = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === "Owner" || req.user.role === "Admin") {
      if (req.query.outletId) filter.outlet = req.query.outletId;
    } else {
      if (!req.user.outlet) return next(createHttpError(400, "User is not assigned to any outlet."));
      filter.outlet = req.user.outlet;
    }

    const purchases = await Purchase.find(filter)
      .populate("supplier")
      .populate("items.product")
      .sort({ date: -1, createdAt: -1 });
    res.status(200).json({ success: true, data: purchases });
  } catch (error) {
    next(error);
  }
};

const updatePurchase = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const purchase = await Purchase.findById(id);
    if (!purchase) return next(createHttpError(404, "Purchase not found!"));
    if (req.user.role !== "Owner" && req.user.role !== "Admin" && purchase.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized"));
    }

    // Check if status changed to Received
    const oldStatus = purchase.status;
    const updatedPurchase = await Purchase.findByIdAndUpdate(id, req.body, { new: true });

    if (oldStatus !== "Received" && updatedPurchase.status === "Received") {
      for (const item of updatedPurchase.items) {
        const product = await InventoryProduct.findById(item.product);
        if (product) {
          product.quantity += item.quantity;
          product.purchaseCost = item.unitCost;
          await product.save();

          await StockMovement.create({
            product: product._id,
            type: "IN",
            quantity: item.quantity,
            notes: `Received via PO #${updatedPurchase.poNumber}`,
            referenceId: updatedPurchase._id,
            outlet: purchase.outlet
          });
        }
      }
    }

    res.status(200).json({ success: true, message: "Purchase updated!", data: updatedPurchase });
  } catch (error) {
    next(error);
  }
};

const deletePurchase = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const purchase = await Purchase.findById(id);
    if (!purchase) return next(createHttpError(404, "Purchase not found!"));
    if (req.user.role !== "Owner" && req.user.role !== "Admin" && purchase.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized"));
    }

    await Purchase.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: "Purchase deleted!" });
  } catch (error) {
    next(error);
  }
};

module.exports = { addPurchase, getPurchases, updatePurchase, deletePurchase };
