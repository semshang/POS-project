const mongoose = require("mongoose");

const purchaseSchema = new mongoose.Schema({
  poNumber: { type: String, required: true },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier", required: true },
  date: { type: Date, default: Date.now },
  totalAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ["Pending", "Received", "Cancelled"],
    default: "Pending"
  },
  items: [{
    product: { type: mongoose.Schema.Types.ObjectId, ref: "InventoryProduct", required: true },
    quantity: { type: Number, required: true },
    unitCost: { type: Number, required: true },
    totalCost: { type: Number, required: true }
  }],
  outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true, index: true }
}, { timestamps: true });

module.exports = mongoose.model("Purchase", purchaseSchema);
