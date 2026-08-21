const PaymentMethod = require("../models/paymentMethodModel");
const CustomError = require("../utils/customError");
const catchAsync = require("../utils/catchAsync");

// Seed Cash if it doesn't exist
const ensureCashExists = async (outletId) => {
    let cash = await PaymentMethod.findOne({ outlet: outletId, isCash: true });
    if (!cash) {
        cash = await PaymentMethod.create({
            name: "Cash",
            description: "Default cash payment",
            isActive: true,
            isCash: true,
            outlet: outletId
        });
    }
    return cash;
};

exports.getPaymentMethods = catchAsync(async (req, res, next) => {
    const outletId = req.user.outlet;
    if (!outletId) {
        // Operational users must belong to an outlet — an outlet-less user
        // must never fall through to an unscoped (cross-tenant) query.
        return next(new CustomError("User is not assigned to any outlet.", 403));
    }

    // Ensure cash exists for this outlet
    await ensureCashExists(outletId);

    const filter = { outlet: outletId };
    
    // If waiter/cashier is requesting, only return active ones
    if (req.query.activeOnly === 'true') {
        filter.isActive = true;
    }

    const methods = await PaymentMethod.find(filter).sort({ isCash: -1, createdAt: 1 });
    
    res.status(200).json({
        success: true,
        data: methods
    });
});

exports.addPaymentMethod = catchAsync(async (req, res, next) => {
    const outletId = req.user.outlet;
    if (!outletId) {
        return next(new CustomError("User is not assigned to any outlet.", 403));
    }

    let qrImage = "";
    if (req.file) {
        qrImage = `/uploads/payments/${outletId}/${req.file.filename}`;
    }

    const newMethod = await PaymentMethod.create({
        name: req.body.name,
        description: req.body.description || "",
        isActive: req.body.isActive === 'true' || req.body.isActive === true,
        isCash: false,
        qrImage: qrImage,
        outlet: outletId
    });

    const io = req.app.get("io");
    if (io) io.to(outletId.toString()).emit("paymentMethodAdded", newMethod);

    res.status(201).json({
        success: true,
        message: "Payment method added successfully",
        data: newMethod
    });
});

exports.updatePaymentMethod = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const outletId = req.user.outlet;
    if (!outletId) {
        return next(new CustomError("User is not assigned to any outlet.", 403));
    }

    const method = await PaymentMethod.findOne({ _id: id, outlet: outletId });
    if (!method) {
        return next(new CustomError("Payment method not found", 404));
    }

    if (method.isCash) {
        if (req.body.isActive === 'false' || req.body.isActive === false) {
             return next(new CustomError("Cash payment cannot be disabled.", 400));
        }
    }

    let qrImage = method.qrImage;
    if (req.file) {
        qrImage = `/uploads/payments/${outletId}/${req.file.filename}`;
    }

    method.name = req.body.name || method.name;
    method.description = req.body.description !== undefined ? req.body.description : method.description;
    
    if (req.body.isActive !== undefined) {
        method.isActive = req.body.isActive === 'true' || req.body.isActive === true;
    }
    
    method.qrImage = qrImage;

    await method.save();

    const io = req.app.get("io");
    if (io) io.to(outletId.toString()).emit("paymentMethodUpdated", method);

    res.status(200).json({
        success: true,
        message: "Payment method updated successfully",
        data: method
    });
});

exports.deletePaymentMethod = catchAsync(async (req, res, next) => {
    const { id } = req.params;
    const outletId = req.user.outlet;
    if (!outletId) {
        return next(new CustomError("User is not assigned to any outlet.", 403));
    }

    const method = await PaymentMethod.findOne({ _id: id, outlet: outletId });

    if (!method) {
        return next(new CustomError("Payment method not found", 404));
    }

    if (method.isCash) {
        return next(new CustomError("Cash payment cannot be deleted.", 400));
    }

    await method.deleteOne();

    const io = req.app.get("io");
    if (io) io.to(outletId.toString()).emit("paymentMethodDeleted", id);

    res.status(200).json({
        success: true,
        message: "Payment method deleted successfully"
    });
});
