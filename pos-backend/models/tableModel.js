const mongoose = require("mongoose");

const tableSchema = new mongoose.Schema({
    tableNo: {
        type: String,
        required: true,
        trim: true
    },
    capacity: {
        type: Number,
        required: true,
        min: 1
    },
    status: {
        type: String,
        enum: ["Available", "Occupied", "Reserved"],
        default: "Available"
    },
    outlet: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Outlet",
        required: true
    }
}, { timestamps: true });

// Prevent duplicate table numbers within the same outlet
tableSchema.index({ tableNo: 1, outlet: 1 }, { unique: true });

module.exports = mongoose.model("Table", tableSchema);
