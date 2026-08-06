const mongoose = require("mongoose");

const reservationSchema = new mongoose.Schema({
    guestDetails: {
        name: { type: String, required: true },
        phone: { type: String, required: true },
        email: { type: String },
        idType: { type: String }, // Passport, National ID, etc.
        idNumber: { type: String },
        citizenshipNumber: { type: String },
        passportNumber: { type: String }
    },
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", required: true },
    checkInDate: { type: Date, required: true },
    checkOutDate: { type: Date, required: true },
    status: {
        type: String,
        enum: ["Pending", "Confirmed", "Checked-in", "Checked-out", "Cancelled"],
        default: "Pending"
    },
    financials: {
        totalRoomAmount: { type: Number, required: true, default: 0 },
        restaurantCharges: { type: Number, default: 0 },
        deposit: { type: Number, default: 0 },
        outstanding: { type: Number, default: 0 }
    },
    payments: [{
        method: { type: String },
        amount: { type: Number }
    }],
    specialRequests: { type: String },
    outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true, index: true },
    checkedInAt: { type: Date },
    checkedOutAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model("Reservation", reservationSchema);
