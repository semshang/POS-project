const Purchase = require("../models/purchaseModel");
const InventoryProduct = require("../models/inventoryProductModel");
const StockMovement = require("../models/stockMovementModel");
const Supplier = require("../models/supplierModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");

const addPurchase = async (req, res, next) => {
  try {
    let outletId = req.user.outlet;
    if (!outletId) return next(createHttpError(400, "Please provide an outlet ID."));

    delete req.body.outlet;

    if (req.body.supplier) {
      const supplierExists = await Supplier.exists({ _id: req.body.supplier, outlet: outletId });
      if (!supplierExists) return next(createHttpError(400, "Supplier not found or not authorized."));
    }

    if (req.body.items && req.body.items.length > 0) {
      const productIds = req.body.items.map(item => item.product);
      const uniqueProductIds = [...new Set(productIds)];
      const prodCount = await InventoryProduct.countDocuments({ _id: { $in: uniqueProductIds }, outlet: outletId });
      if (prodCount !== uniqueProductIds.length) {
        return next(createHttpError(400, "One or more products not found or not authorized."));
      }
    }

    const supportsTransactions = req.app.get("supportsTransactions") === true;
    let session = null;
    if (supportsTransactions) {
      session = await mongoose.startSession();
      session.startTransaction();
    }

    try {
      const newPurchase = new Purchase({ ...req.body, outlet: outletId });
      if (session) {
        await newPurchase.save({ session });
      } else {
        await newPurchase.save();
      }

      if (newPurchase.status === "Received") {
        const rollbackLog = [];
        try {
          for (const item of newPurchase.items) {
            const product = await InventoryProduct.findOneAndUpdate(
              { _id: item.product, outlet: outletId },
              {
                $inc: { quantity: item.quantity },
                $set: { purchaseCost: item.unitCost }
              },
              session ? { new: true, session } : { new: true }
            );

            if (!product) {
              throw new Error("Product missing during stock update");
            }

            rollbackLog.push({ product: item.product, quantity: item.quantity });

            const movement = new StockMovement({
              product: product._id,
              type: "IN",
              quantity: item.quantity,
              notes: `Received via PO #${newPurchase.poNumber}`,
              referenceId: newPurchase._id,
              outlet: outletId
            });

            if (session) {
              await movement.save({ session });
            } else {
              await movement.save();
              rollbackLog[rollbackLog.length - 1].movementId = movement._id;
            }
          }
        } catch (innerErr) {
          if (!session) {
            for (const log of rollbackLog) {
              await InventoryProduct.updateOne(
                { _id: log.product, outlet: outletId },
                { $inc: { quantity: -log.quantity } }
              );
              if (log.movementId) await StockMovement.deleteOne({ _id: log.movementId });
            }
            await Purchase.deleteOne({ _id: newPurchase._id });
          }
          throw innerErr;
        }
      }

      if (session) await session.commitTransaction();
      res.status(201).json({ success: true, message: "Purchase order created!", data: newPurchase });
    } catch (error) {
      if (session) await session.abortTransaction();
      next(error);
    } finally {
      if (session) session.endSession();
    }
  } catch (error) {
    next(error);
  }
};

const getPurchases = async (req, res, next) => {
  try {
    const filter = {};
    if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
      }
      filter.outlet = req.user.outlet;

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

    const purchase = await Purchase.findOne({ _id: id, outlet: req.user.outlet });
    if (!purchase) return next(createHttpError(404, "Not found or not authorized"));

    delete req.body.outlet;

    if (req.body.supplier) {
      const supplierExists = await Supplier.exists({ _id: req.body.supplier, outlet: req.user.outlet });
      if (!supplierExists) return next(createHttpError(400, "Supplier not found or not authorized."));
    }

    if (req.body.items && req.body.items.length > 0) {
      const productIds = req.body.items.map(item => item.product);
      const uniqueProductIds = [...new Set(productIds)];
      const prodCount = await InventoryProduct.countDocuments({ _id: { $in: uniqueProductIds }, outlet: req.user.outlet });
      if (prodCount !== uniqueProductIds.length) {
        return next(createHttpError(400, "One or more products not found or not authorized."));
      }
    }

    const supportsTransactions = req.app.get("supportsTransactions") === true;
    let session = null;
    if (supportsTransactions) {
      session = await mongoose.startSession();
      session.startTransaction();
    }

    try {
      const oldStatus = purchase.status;
      const updatedPurchase = await Purchase.findOneAndUpdate({ _id: id, outlet: req.user.outlet }, req.body, session ? { new: true, session } : { new: true });

      if (oldStatus !== "Received" && updatedPurchase.status === "Received") {
        const rollbackLog = [];
        try {
          for (const item of updatedPurchase.items) {
            const product = await InventoryProduct.findOneAndUpdate(
              { _id: item.product, outlet: purchase.outlet },
              {
                $inc: { quantity: item.quantity },
                $set: { purchaseCost: item.unitCost }
              },
              session ? { new: true, session } : { new: true }
            );

            if (!product) {
              throw new Error("Product missing during stock update");
            }

            rollbackLog.push({ product: item.product, quantity: item.quantity });

            const movement = new StockMovement({
              product: product._id,
              type: "IN",
              quantity: item.quantity,
              notes: `Received via PO #${updatedPurchase.poNumber}`,
              referenceId: updatedPurchase._id,
              outlet: purchase.outlet
            });

            if (session) {
              await movement.save({ session });
            } else {
              await movement.save();
              rollbackLog[rollbackLog.length - 1].movementId = movement._id;
            }
          }
        } catch (innerErr) {
          if (!session) {
            for (const log of rollbackLog) {
              await InventoryProduct.updateOne(
                { _id: log.product, outlet: purchase.outlet },
                { $inc: { quantity: -log.quantity } }
              );
              if (log.movementId) await StockMovement.deleteOne({ _id: log.movementId });
            }
            const prevDoc = purchase.toObject();
            delete prevDoc._id;
            await Purchase.updateOne({ _id: id }, prevDoc);
          }
          throw innerErr;
        }
      }

      if (session) await session.commitTransaction();
      res.status(200).json({ success: true, message: "Purchase updated!", data: updatedPurchase });
    } catch (error) {
      if (session) await session.abortTransaction();
      next(error);
    } finally {
      if (session) session.endSession();
    }
  } catch (error) {
    next(error);
  }
};

const deletePurchase = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const purchase = await Purchase.findOne({ _id: id, outlet: req.user.outlet });
    if (!purchase) return next(createHttpError(404, "Not found or not authorized"));

    await Purchase.deleteOne({ _id: id, outlet: req.user.outlet });
    res.status(200).json({ success: true, message: "Purchase deleted!" });
  } catch (error) {
    next(error);
  }
};

module.exports = { addPurchase, getPurchases, updatePurchase, deletePurchase };
