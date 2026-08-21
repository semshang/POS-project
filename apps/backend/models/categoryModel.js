const mongoose = require("mongoose");

const categorySchema = new mongoose.Schema({
  name: { type: String, required: true },
  icon: { type: String, default: "🍲" },
  bgColor: { type: String, default: "#b73e3e" },
  isDisabled: { type: Boolean, default: false },
  order: { type: Number, default: 0 },
  outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true }
}, { timestamps: true });

// Compound index to ensure category names are unique per outlet
categorySchema.index({ name: 1, outlet: 1 }, { unique: true });

module.exports = mongoose.model("Category", categorySchema);
