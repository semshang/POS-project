const mongoose = require("mongoose");

// Authoritative payment records. Amounts are always computed by the server
// from the order's bills; clients can only request a settlement, never
// declare one. Online gateway methods are deliberately excluded from the
// enum until server-side gateway verification exists.
const paymentSchema = new mongoose.Schema(
    {
        order: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Order",
            required: true,
        },
        outlet: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Outlet",
            required: true,
        },
        amount: {
            type: Number,
            required: true,
            min: 0,
        },
        currency: {
            type: String,
            default: "NPR",
        },
        method: {
            type: String,
            enum: ["Cash", "Room Bill"],
            required: true,
        },
        status: {
            type: String,
            enum: ["Completed", "Void"],
            default: "Completed",
            required: true,
        },
        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        notes: {
            type: String,
            trim: true,
        },
        clientRequestId: {
            type: String,
            trim: true,
            minlength: 1,
            maxlength: 64,
        },
    },
    {
        timestamps: true,
    }
);

paymentSchema.index({ order: 1, status: 1 });
paymentSchema.index({ outlet: 1, createdAt: -1 });
// Idempotency: a retried settlement with the same clientRequestId must never
// create a second payment for the same outlet.
paymentSchema.index(
    { outlet: 1, clientRequestId: 1 },
    { unique: true, partialFilterExpression: { clientRequestId: { $exists: true, $type: "string" } } }
);

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;
