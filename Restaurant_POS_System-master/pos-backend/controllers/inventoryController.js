const InventoryProduct = require("../models/inventoryProductModel");
const InventoryHistory = require("../models/inventoryHistoryModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");

const addProduct = async (req, res, next) => {
  try {
    let outletId = req.body.outlet;
    if (req.user.role !== "Owner" && req.user.role !== "Admin") {
      outletId = req.user.outlet;
    }
    if (!outletId) return next(createHttpError(400, "Please provide an outlet ID."));

    const productData = { ...req.body, outlet: outletId };
    
    if (req.file) {
      productData.image = `/uploads/inventory/${req.file.filename}`;
    }

    const product = new InventoryProduct(productData);
    await product.save();
    
    // Log initial stock 
    await InventoryHistory.create({
      product: product._id,
      user: req.user._id,
      action: "Create",
      quantityChange: product.quantity,
      notes: "Initial item creation",
      device: req.headers["user-agent"] || "Unknown",
      outlet: outletId
    });
    
    if (req.app.get("io")) {
      req.app.get("io").to(outletId.toString()).emit("inventoryUpdated", product);
    }

    res.status(201).json({ success: true, message: "Product added!", data: product });
  } catch (error) {
    if (error.code === 11000) {
      return next(createHttpError(400, "Duplicate barcode or SKU detected."));
    }
    next(error);
  }
};

const getProducts = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === "Owner" || req.user.role === "Admin") {
      if (req.query.outletId) filter.outlet = req.query.outletId;
    } else {
      if (!req.user.outlet) return next(createHttpError(400, "User is not assigned to any outlet."));
      filter.outlet = req.user.outlet;
    }

    const products = await InventoryProduct.find(filter)
      .populate("category", "name icon bgColor")
      .populate("supplier", "name email phone")
      .sort({ createdAt: -1 });

    // Compute basic Dashboard stats here for convenience
    const activeProducts = products.filter(p => !p.isArchived);
    const lowStockProducts = activeProducts.filter(p => p.status === "Low Stock");
    const outOfStockProducts = activeProducts.filter(p => p.status === "Out of Stock");
    
    // "Expiring Soon" logic: Expiry date within next 30 days
    const thirtyDaysFromNow = new Date();
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
    const expiringSoonCount = activeProducts.filter(p => p.expiryDate && p.expiryDate <= thirtyDaysFromNow && p.expiryDate >= new Date()).length;

    const availableStock = activeProducts.reduce((acc, curr) => acc + curr.quantity, 0);
    const inventoryCost = activeProducts.reduce((acc, curr) => acc + (curr.quantity * curr.purchaseCost), 0);

    res.status(200).json({ 
      success: true, 
      data: products,
      stats: {
        totalProducts: activeProducts.length,
        availableStock,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        expiringSoonCount,
        inventoryCost
      }
    });
  } catch (error) {
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const product = await InventoryProduct.findById(id);
    if (!product) return next(createHttpError(404, "Product not found!"));
    if (req.user.role !== "Owner" && req.user.role !== "Admin" && product.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized"));
    }

    const prevQuantity = product.quantity;
    
    if (req.file) {
      req.body.image = `/uploads/inventory/${req.file.filename}`;
    }
    
    // Update product
    Object.assign(product, req.body);
    await product.save();

    // Determine manual stock movement if quantity changed explicitly in edit
    if (req.body.quantity !== undefined && req.body.quantity !== prevQuantity) {
      const diff = req.body.quantity - prevQuantity;
      await InventoryHistory.create({
        product: product._id,
        user: req.user._id,
        action: "Edit",
        quantityChange: diff,
        notes: "Manual adjustment via Edit",
        device: req.headers["user-agent"] || "Unknown",
        outlet: product.outlet
      });
    }

    if (req.app.get("io")) {
      req.app.get("io").to(product.outlet.toString()).emit("inventoryUpdated", product);
    }

    res.status(200).json({ success: true, message: "Product updated!", data: product });
  } catch (error) {
    if (error.code === 11000) {
      return next(createHttpError(400, "Duplicate barcode or SKU detected."));
    }
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const product = await InventoryProduct.findById(id);
    if (!product) return next(createHttpError(404, "Product not found!"));
    if (req.user.role !== "Owner" && req.user.role !== "Admin" && product.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized"));
    }

    await InventoryHistory.create({
      product: product._id,
      user: req.user._id,
      action: "Delete",
      quantityChange: -product.quantity,
      notes: "Product permanently deleted",
      device: req.headers["user-agent"] || "Unknown",
      outlet: product.outlet
    });

    await InventoryProduct.findByIdAndDelete(id);

    if (req.app.get("io")) {
      req.app.get("io").to(product.outlet.toString()).emit("inventoryUpdated", { _id: id, deleted: true });
    }

    res.status(200).json({ success: true, message: "Product deleted!" });
  } catch (error) {
    next(error);
  }
};

const addStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity, notes } = req.body;
    
    if (quantity <= 0) return next(createHttpError(400, "Quantity to add must be greater than 0."));

    const product = await InventoryProduct.findById(id);
    if (!product) return next(createHttpError(404, "Product not found!"));
    if (req.user.role !== "Owner" && req.user.role !== "Admin" && product.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized"));
    }

    product.quantity += quantity;
    await product.save();

    await InventoryHistory.create({
      product: product._id,
      user: req.user._id,
      action: "Add Stock",
      quantityChange: quantity,
      notes: notes || "Added stock",
      device: req.headers["user-agent"] || "Unknown",
      outlet: product.outlet
    });

    if (req.app.get("io")) {
      req.app.get("io").to(product.outlet.toString()).emit("inventoryUpdated", product);
    }

    res.status(200).json({ success: true, message: "Stock added!", data: product });
  } catch (error) {
    next(error);
  }
};

const reduceStock = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { quantity, notes } = req.body;
    
    if (quantity <= 0) return next(createHttpError(400, "Quantity to reduce must be greater than 0."));

    const product = await InventoryProduct.findById(id);
    if (!product) return next(createHttpError(404, "Product not found!"));
    if (req.user.role !== "Owner" && req.user.role !== "Admin" && product.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized"));
    }

    if (product.quantity - quantity < 0) {
      return next(createHttpError(400, "Cannot reduce stock below 0. Current stock: " + product.quantity));
    }

    product.quantity -= quantity;
    await product.save();

    await InventoryHistory.create({
      product: product._id,
      user: req.user._id,
      action: "Reduce Stock",
      quantityChange: -quantity,
      notes: notes || "Reduced stock",
      device: req.headers["user-agent"] || "Unknown",
      outlet: product.outlet
    });

    if (req.app.get("io")) {
      req.app.get("io").to(product.outlet.toString()).emit("inventoryUpdated", product);
    }

    res.status(200).json({ success: true, message: "Stock reduced!", data: product });
  } catch (error) {
    next(error);
  }
};

const getHistory = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const history = await InventoryHistory.find({ product: id })
      .populate("user", "name role")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: history });
  } catch (error) {
    next(error);
  }
};

module.exports = { addProduct, getProducts, updateProduct, deleteProduct, addStock, reduceStock, getHistory };
