const mongoose = require("mongoose");

const inventoryProductSchema = new mongoose.Schema({
  name: { type: String, required: true },
  sku: { type: String },
  barcode: { type: String, sparse: true, unique: true },
  description: { type: String },
  category: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  unit: { type: String, required: true },
  quantity: { type: Number, default: 0, min: 0 },
  minStockLevel: { type: Number, default: 10, min: 0 },
  price: { type: Number, default: 0 }, // Selling price
  purchaseCost: { type: Number, default: 0 },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: "Supplier" },
  expiryDate: { type: Date },
  image: { type: String, default: "" },
  status: {
    type: String,
    enum: ["In Stock", "Low Stock", "Out of Stock"],
    default: "In Stock"
  },
  isArchived: { type: Boolean, default: false },
  outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true, index: true }
}, { timestamps: true });

// Auto-update status based on quantity
inventoryProductSchema.pre("save", function (next) {
  if (this.quantity <= 0) {
    this.status = "Out of Stock";
  } else if (this.quantity <= this.minStockLevel) {
    this.status = "Low Stock";
  } else {
    this.status = "In Stock";
  }
  next();
});

module.exports = mongoose.model("InventoryProduct", inventoryProductSchema);
