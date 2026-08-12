const mongoose = require("mongoose");

const paymentMethodSchema = new mongoose.Schema({
  name: { type: String, required: true },
  qrImage: { type: String, default: "" },
  description: { type: String, default: "" },
  isActive: { type: Boolean, default: true },
  isCash: { type: Boolean, default: false }, // Cannot be deleted or disabled if true
  outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true }
}, { timestamps: true });

module.exports = mongoose.model("PaymentMethod", paymentMethodSchema);
