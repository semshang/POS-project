const Category = require("../models/categoryModel");
const { categorySchema } = require("../utils/validators");
const CustomError = require("../utils/customError");
const catchAsync = require("../utils/catchAsync");

exports.addCategory = catchAsync(async (req, res, next) => {
  const parsedData = categorySchema.parse(req.body);
  const outletId = req.user.outlet; // Assuming user has an outlet

  const newCategory = await Category.create({
    ...parsedData,
    outlet: outletId
  });

  const io = req.app.get("io");
  if (io) io.to(outletId.toString()).emit("categoryAdded", newCategory);

  res.status(201).json({
    success: true,
    message: "Category created successfully",
    category: newCategory
  });
});

exports.getCategories = catchAsync(async (req, res, next) => {
  const outletId = req.user.outlet;
  
  const categories = await Category.find({ outlet: outletId }).sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    categories
  });
});

exports.updateCategory = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const parsedData = categorySchema.partial().parse(req.body); // Allow partial updates
  const outletId = req.user.outlet;

  const category = await Category.findOneAndUpdate(
    { _id: id, outlet: outletId },
    parsedData,
    { new: true, runValidators: true }
  );

  if (!category) {
    return next(new CustomError("Category not found", 404));
  }

  const io = req.app.get("io");
  if (io) io.to(outletId.toString()).emit("categoryUpdated", category);

  res.status(200).json({
    success: true,
    message: "Category updated successfully",
    category
  });
});

exports.deleteCategory = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const outletId = req.user.outlet;

  const InventoryProduct = require("../models/inventoryProductModel");
  const MenuItem = require("../models/menuItemModel");

  const inventoryCount = await InventoryProduct.countDocuments({ category: id, outlet: outletId });
  const menuCount = await MenuItem.countDocuments({ categoryId: id, outlet: outletId });

  if (inventoryCount > 0 || menuCount > 0) {
    return next(new CustomError("This category is currently assigned to inventory items or menu items. Please move those items to another category before deleting.", 400));
  }

  const category = await Category.findOneAndDelete({ _id: id, outlet: outletId });

  if (!category) {
    return next(new CustomError("Category not found", 404));
  }

  const io = req.app.get("io");
  if (io) io.to(outletId.toString()).emit("categoryDeleted", id);

  res.status(200).json({
    success: true,
    message: "Category deleted successfully"
  });
});
