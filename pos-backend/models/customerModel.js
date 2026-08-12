const mongoose = require("mongoose");

const customerSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    phone: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        trim: true
    },
    outlet: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Outlet",
        required: true
    }
}, { timestamps: true });

// Prevent duplicate customers within the same outlet
customerSchema.index({ phone: 1, outlet: 1 }, { unique: true });

module.exports = mongoose.model("Customer", customerSchema);
