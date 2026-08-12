const mongoose = require("mongoose");

const menuItemSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, default: "" },
  price: { type: Number, required: true },
  image: { type: String, default: "" },
  dietaryTags: { 
    type: String, 
    enum: ["Vegetarian", "Non-Vegetarian", "Vegan", "None"],
    default: "None"
  },
  isAvailable: { type: Boolean, default: true },
  prepStation: { 
    type: String, 
    enum: ["Kitchen", "Bar", "Dessert", "None"],
    default: "Kitchen"
  },
  discount: { type: Number, default: 0 },
  preparationTime: { type: Number, default: 15 },
  isTodaysSpecial: { type: Boolean, default: false },
  categoryId: { type: mongoose.Schema.Types.ObjectId, ref: "Category", required: true },
  recipe: [{
    ingredient: { type: mongoose.Schema.Types.ObjectId, ref: "InventoryProduct" },
    quantity: { type: Number, required: true }
  }],
  outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true }
}, { timestamps: true });

module.exports = mongoose.model("MenuItem", menuItemSchema);
