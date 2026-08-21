const express = require("express");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const paymentMethodController = require("../controllers/paymentMethodController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { addPaymentMethodSchema, updatePaymentMethodSchema } = require("../utils/validators");
const { magicByteValidator } = require("../middlewares/magicByteValidator");

const router = express.Router();

// Configure Multer for local storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const outletId = req.user.outlet.toString();
    const outletUploadDir = path.join(__dirname, "../public/uploads/payments", outletId);
    if (!fs.existsSync(outletUploadDir)) {
      fs.mkdirSync(outletUploadDir, { recursive: true });
    }
    cb(null, outletUploadDir);
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1E9);
    cb(null, "qr-" + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({ 
  storage: storage,
  limits: { fileSize: 2 * 1024 * 1024 },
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

router.get("/", paymentMethodController.getPaymentMethods);
router.post("/", checkPermission("PaymentManagement", "Create"), upload.single("qrImage"), magicByteValidator, validateBody(addPaymentMethodSchema), paymentMethodController.addPaymentMethod);
router.put("/:id", checkPermission("PaymentManagement", "Edit"), upload.single("qrImage"), magicByteValidator, validateBody(updatePaymentMethodSchema), paymentMethodController.updatePaymentMethod);
router.delete("/:id", checkPermission("PaymentManagement", "Delete"), paymentMethodController.deletePaymentMethod);

module.exports = router;
