const StockMovement = require("../models/stockMovementModel");
const InventoryProduct = require("../models/inventoryProductModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");

const addStockMovement = async (req, res, next) => {
  try {
    let outletId = req.user.outlet;
    if (!outletId) return next(createHttpError(400, "Please provide an outlet ID."));

    const { product, type, quantity, notes } = req.body;
    if (!product || !type || quantity === undefined) {
      return next(createHttpError(400, "Product, type, and quantity are required."));
    }
    
    const qtyNum = Number(quantity);
    if (!Number.isFinite(qtyNum) || qtyNum <= 0) {
      return next(createHttpError(400, "Quantity must be a positive number."));
    }

    let prodRecord;
    if (type === "IN") {
      prodRecord = await InventoryProduct.findOneAndUpdate(
        { _id: product, outlet: outletId },
        { $inc: { quantity: qtyNum } },
        { new: true }
      );
    } else {
      prodRecord = await InventoryProduct.findOneAndUpdate(
        { _id: product, outlet: outletId, quantity: { $gte: qtyNum } },
        { $inc: { quantity: -qtyNum } },
        { new: true }
      );
    }

    if (!prodRecord) {
      return next(createHttpError(400, "Product not found or insufficient stock."));
    }

    const movement = new StockMovement({ product, type, quantity: qtyNum, notes, outlet: outletId });
    await movement.save();

    res.status(201).json({ success: true, message: "Stock movement recorded!", data: movement });
  } catch (error) {
    next(error);
  }
};

const getStockMovements = async (req, res, next) => {
  try {
    const filter = {};
    if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
      }
      filter.outlet = req.user.outlet;

    if (req.query.productId) {
      filter.product = req.query.productId;
    }

    const movements = await StockMovement.find(filter)
      .populate("product")
      .sort({ date: -1, createdAt: -1 });

    res.status(200).json({ success: true, data: movements });
  } catch (error) {
    next(error);
  }
};

module.exports = { addStockMovement, getStockMovements };
