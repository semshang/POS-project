const mongoose = require("mongoose");

const paymentSchema = new mongoose.Schema(
    {
        paymentId: {
            type: String,
            trim: true,
            required: true,
            unique: true,
        },

        orderId: {
            type: String,
            trim: true,
        },

        amount: {
            type: Number,
            required: true,
            min: 0,
        },

        currency: {
            type: String,
            trim: true,
            default: "INR",
        },

        status: {
            type: String,
            trim: true,
            required: true,
        },

        method: {
            type: String,
            trim: true,
            required: true,
        },

        email: {
            type: String,
            trim: true,
            lowercase: true,
        },

        contact: {
            type: String,
            trim: true,
        },

        createdAt: {
            type: Date,
            default: Date.now,
        },
    },
    {
        timestamps: true,
    }
);

paymentSchema.index({ orderId: 1 });
paymentSchema.index({ createdAt: -1 });

const Payment = mongoose.model("Payment", paymentSchema);

module.exports = Payment;