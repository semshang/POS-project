const express = require("express");
const { addPurchase, getPurchases, updatePurchase, deletePurchase } = require("../controllers/purchaseController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { addPurchaseSchema, updatePurchaseSchema } = require("../utils/validators");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", checkPermission("InventoryManagement", "Create"), validateBody(addPurchaseSchema), addPurchase);
router.get("/", getPurchases);
router.put("/:id", checkPermission("InventoryManagement", "Edit"), validateBody(updatePurchaseSchema), updatePurchase);
router.delete("/:id", checkPermission("InventoryManagement", "Delete"), deletePurchase);

module.exports = router;
