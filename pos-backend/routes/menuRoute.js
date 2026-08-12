const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const menuController = require("../controllers/menuController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { menuItemSchema, updateMenuItemSchema } = require("../utils/validators");

const router = express.Router();

// Ensure upload directory exists
const uploadDir = path.join(__dirname, "../public/uploads/menu");
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Configure Multer for local storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, "menu-" + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB limit
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp/;
    const mimetype = filetypes.test(file.mimetype);
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error("Only images (jpeg, jpg, png, webp) are allowed"));
  }
});

// All routes require authentication
router.use(isVerifiedUser);

router.post("/", checkPermission("FoodManagement", "Create"), upload.single("image"), validateBody(menuItemSchema), menuController.addMenuItem);
router.get("/", menuController.getMenuItems);
router.put("/:id", checkPermission("FoodManagement", "Edit"), upload.single("image"), validateBody(updateMenuItemSchema), menuController.updateMenuItem);
router.delete("/:id", checkPermission("FoodManagement", "Delete"), menuController.deleteMenuItem);

module.exports = router;
