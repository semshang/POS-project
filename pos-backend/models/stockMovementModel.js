const mongoose = require("mongoose");

const stockMovementSchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "InventoryProduct", required: true },
  type: {
    type: String,
    enum: ["IN", "OUT", "DAMAGE", "EXPIRED", "USAGE"],
    required: true
  },
  quantity: { type: Number, required: true },
  date: { type: Date, default: Date.now },
  notes: { type: String },
  referenceId: { type: String }, // e.g., Purchase Order ID, Order ID
  outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true, index: true }
}, { timestamps: true });

module.exports = mongoose.model("StockMovement", stockMovementSchema);
