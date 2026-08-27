const MenuItem = require("../models/menuItemModel");
const Category = require("../models/categoryModel");
const { menuItemSchema } = require("../utils/validators");
const CustomError = require("../utils/customError");
const catchAsync = require("../utils/catchAsync");
const logActivity = require("../utils/activityLogger");

exports.addMenuItem = catchAsync(async (req, res, next) => {
  // If an image was uploaded, req.file will be populated by Multer
  let imagePath = "";
  if (req.file) {
    imagePath = `/uploads/menu/${req.user.outlet}/${req.file.filename}`;
  } else if (req.body.image) {
    imagePath = req.body.image;
  }

  // Combine body and image path
  const payload = {
    ...req.body,
    price: Number(req.body.price),
    isAvailable: req.body.isAvailable === 'true' || req.body.isAvailable === true,
    isTodaysSpecial: req.body.isTodaysSpecial === 'true' || req.body.isTodaysSpecial === true,
  };
  if (req.body.discount) payload.discount = Number(req.body.discount);
  if (req.body.preparationTime) payload.preparationTime = Number(req.body.preparationTime);
  if (imagePath) payload.image = imagePath;

  const parsedData = menuItemSchema.parse(payload);
  const outletId = req.user.outlet;

  // Ensure category belongs to this outlet
  const category = await Category.findOne({ _id: parsedData.categoryId, outlet: outletId });
  if (!category) {
    return next(new CustomError("Category not found or does not belong to this outlet", 400));
  }

  let newMenuItem = await MenuItem.create({
    ...parsedData,
    outlet: outletId
  });

  newMenuItem = await MenuItem.findById(newMenuItem._id).populate('categoryId', 'name bgColor icon');

  // Emit to socket
  const io = req.app.get("io");
  if (io) io.to(outletId.toString()).emit("menuItemAdded", newMenuItem);

  await logActivity(req, 'MENU_UPDATED', `Created menu item: ${newMenuItem.name}`, 'Menu');

  res.status(201).json({
    success: true,
    message: "Menu item created successfully",
    menuItem: newMenuItem
  });
});

exports.getMenuItems = catchAsync(async (req, res, next) => {
  const outletId = req.user.outlet;
  
  // Optionally filter by category
  const filter = { outlet: outletId };
  if (req.query.category) {
    filter.categoryId = req.query.category;
  }

  const menuItems = await MenuItem.find(filter)
    .populate('categoryId', 'name bgColor icon')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    menuItems
  });
});

exports.updateMenuItem = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const outletId = req.user.outlet;

  let imagePath = "";
  if (req.file) {
    imagePath = `/uploads/menu/${outletId}/${req.file.filename}`;
  } else if (req.body.image) {
    imagePath = req.body.image;
  }

  const payload = { ...req.body };
  if (payload.price) payload.price = Number(payload.price);
  if (payload.isAvailable !== undefined) payload.isAvailable = payload.isAvailable === 'true' || payload.isAvailable === true;
  if (payload.isTodaysSpecial !== undefined) payload.isTodaysSpecial = payload.isTodaysSpecial === 'true' || payload.isTodaysSpecial === true;
  if (payload.discount) payload.discount = Number(payload.discount);
  if (payload.preparationTime) payload.preparationTime = Number(payload.preparationTime);
  if (imagePath) payload.image = imagePath;

  const parsedData = menuItemSchema.partial().parse(payload); 

  if (parsedData.categoryId) {
    const category = await Category.findOne({ _id: parsedData.categoryId, outlet: outletId });
    if (!category) {
      return next(new CustomError("Category not found", 400));
    }
  }

  const menuItem = await MenuItem.findOneAndUpdate(
    { _id: id, outlet: outletId },
    parsedData,
    { new: true, runValidators: true }
  ).populate('categoryId', 'name bgColor icon');

  if (!menuItem) {
    return next(new CustomError("Menu item not found", 404));
  }

  // Emit to socket
  const io = req.app.get("io");
  if (io) io.to(outletId.toString()).emit("menuItemUpdated", menuItem);

  await logActivity(req, 'MENU_UPDATED', `Updated menu item: ${menuItem.name}`, 'Menu');

  res.status(200).json({
    success: true,
    message: "Menu item updated successfully",
    menuItem
  });
});

exports.deleteMenuItem = catchAsync(async (req, res, next) => {
  const { id } = req.params;
  const outletId = req.user.outlet;

  const menuItem = await MenuItem.findOneAndDelete({ _id: id, outlet: outletId });

  if (!menuItem) {
    return next(new CustomError("Menu item not found", 404));
  }

  // Emit to socket
  const io = req.app.get("io");
  if (io) io.to(outletId.toString()).emit("menuItemDeleted", id);

  await logActivity(req, 'MENU_UPDATED', `Deleted menu item: ${menuItem.name}`, 'Menu');

  res.status(200).json({
    success: true,
    message: "Menu item deleted successfully"
  });
});
