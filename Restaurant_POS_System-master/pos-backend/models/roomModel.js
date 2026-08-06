const mongoose = require("mongoose");

const roomSchema = new mongoose.Schema({
    roomNo: { type: String, required: true },
    roomName: { type: String },
    type: { type: String, required: true },
    roomServices: [{ type: String }],
    bed: { type: String, required: true }, // King, Queen, Twin, etc.
    capacity: { type: Number, required: true },
    pricePerNight: { type: Number, required: true },
    status: {
        type: String,
        enum: ["Available", "Occupied", "Reserved", "Cleaning Required", "Under Maintenance", "Payment Pending", "Check Out Completed"],
        default: "Available"
    },
    description: { type: String },
    images: [{ type: String }],
    isActive: { type: Boolean, default: true },
    currentReservation: { type: mongoose.Schema.Types.ObjectId, ref: "Reservation" },
    outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true }
}, { timestamps: true });

roomSchema.index({ outlet: 1, roomNo: 1 }, { unique: true });

module.exports = mongoose.model("Room", roomSchema);
