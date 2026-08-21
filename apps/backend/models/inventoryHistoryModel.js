const mongoose = require("mongoose");

const inventoryHistorySchema = new mongoose.Schema({
  product: { type: mongoose.Schema.Types.ObjectId, ref: "InventoryProduct", required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  action: { 
    type: String, 
    enum: ["Create", "Edit", "Add Stock", "Reduce Stock", "Delete"], 
    required: true 
  },
  quantityChange: { type: Number, default: 0 },
  notes: { type: String },
  device: { type: String, default: "Web" },
  outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true, index: true }
}, { timestamps: true });

module.exports = mongoose.model("InventoryHistory", inventoryHistorySchema);
