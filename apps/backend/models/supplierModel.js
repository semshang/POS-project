const mongoose = require("mongoose");

const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true },
  phone: { type: String, required: true },
  email: { type: String },
  address: { type: String },
  outstandingPayments: { type: Number, default: 0 },
  outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true, index: true }
}, { timestamps: true });

module.exports = mongoose.model("Supplier", supplierSchema);
