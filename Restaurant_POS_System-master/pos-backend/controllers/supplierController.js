const Supplier = require("../models/supplierModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");

const addSupplier = async (req, res, next) => {
  try {
    let outletId = req.body.outlet;
    if (req.user.role !== "Owner" && req.user.role !== "Admin") {
      outletId = req.user.outlet;
    }
    if (!outletId) return next(createHttpError(400, "Please provide an outlet ID."));

    const newSupplier = new Supplier({ ...req.body, outlet: outletId });
    await newSupplier.save();
    res.status(201).json({ success: true, message: "Supplier added!", data: newSupplier });
  } catch (error) {
    next(error);
  }
};

const getSuppliers = async (req, res, next) => {
  try {
    const filter = {};
    if (req.user.role === "Owner" || req.user.role === "Admin") {
      if (req.query.outletId) filter.outlet = req.query.outletId;
    } else {
      if (!req.user.outlet) return next(createHttpError(400, "User is not assigned to any outlet."));
      filter.outlet = req.user.outlet;
    }

    const suppliers = await Supplier.find(filter).sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: suppliers });
  } catch (error) {
    next(error);
  }
};

const updateSupplier = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const supplier = await Supplier.findById(id);
    if (!supplier) return next(createHttpError(404, "Supplier not found!"));
    if (req.user.role !== "Owner" && req.user.role !== "Admin" && supplier.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized"));
    }

    const updatedSupplier = await Supplier.findByIdAndUpdate(id, req.body, { new: true });
    res.status(200).json({ success: true, message: "Supplier updated!", data: updatedSupplier });
  } catch (error) {
    next(error);
  }
};

const deleteSupplier = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const supplier = await Supplier.findById(id);
    if (!supplier) return next(createHttpError(404, "Supplier not found!"));
    if (req.user.role !== "Owner" && req.user.role !== "Admin" && supplier.outlet.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized"));
    }

    await Supplier.findByIdAndDelete(id);
    res.status(200).json({ success: true, message: "Supplier deleted!" });
  } catch (error) {
    next(error);
  }
};

module.exports = { addSupplier, getSuppliers, updateSupplier, deleteSupplier };
