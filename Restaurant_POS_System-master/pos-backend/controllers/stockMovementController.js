const StockMovement = require("../models/stockMovementModel");
const InventoryProduct = require("../models/inventoryProductModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");

const addStockMovement = async (req, res, next) => {
  try {
    let outletId = req.body.outlet;
    if (req.user.role !== "Owner" && req.user.role !== "Admin") {
      outletId = req.user.outlet;
    }
    if (!outletId) return next(createHttpError(400, "Please provide an outlet ID."));

    const { product, type, quantity, notes } = req.body;
    if (!product || !type || !quantity) {
      return next(createHttpError(400, "Product, type, and quantity are required."));
    }

    const prodRecord = await InventoryProduct.findById(product);
    if (!prodRecord) return next(createHttpError(404, "Product not found"));

    if (type === "IN") {
      prodRecord.quantity += Number(quantity);
    } else {
      prodRecord.quantity -= Number(quantity);
    }

    await prodRecord.save();

    const movement = new StockMovement({ ...req.body, outlet: outletId });
    await movement.save();

    res.status(201).json({ success: true, message: "Stock movement recorded!", data: movement });
  } catch (error) {
    next(error);
  }
};

const getStockMovements = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === "Owner" || req.user.role === "Admin") {
      if (req.query.outletId) filter.outlet = req.query.outletId;
    } else {
      if (!req.user.outlet) return next(createHttpError(400, "User is not assigned to any outlet."));
      filter.outlet = req.user.outlet;
    }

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
