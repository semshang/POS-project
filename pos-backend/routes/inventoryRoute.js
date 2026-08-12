const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { addProduct, getProducts, updateProduct, deleteProduct, addStock, reduceStock, getHistory } = require("../controllers/inventoryController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { addProductSchema, updateProductSchema, adjustStockSchema } = require("../utils/validators");

const router = express.Router();

// Ensure upload directory exists
const uploadDir = path.join(__dirname, "../public/uploads/inventory");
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
    cb(null, "inv-" + uniqueSuffix + path.extname(file.originalname));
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

router.use(isVerifiedUser);

// Owner/Admin/Manager: Create, Edit, Add Stock
// Staff/Kitchen: View Only

router.post("/", checkPermission("InventoryManagement", "Create"), upload.single("image"), validateBody(addProductSchema), addProduct);
router.get("/", getProducts); // Anyone authenticated can view

router.put("/:id", checkPermission("InventoryManagement", "Edit"), upload.single("image"), validateBody(updateProductSchema), updateProduct);
router.delete("/:id", checkPermission("InventoryManagement", "Delete"), deleteProduct);

// Stock specific operations
router.post("/:id/add-stock", checkPermission("InventoryManagement", "Add Stock"), validateBody(adjustStockSchema), addStock);
router.post("/:id/reduce-stock", checkPermission("InventoryManagement", "Reduce Stock"), validateBody(adjustStockSchema), reduceStock);

// History 
router.get("/:id/history", checkPermission("InventoryManagement", "View"), getHistory);

module.exports = router;
