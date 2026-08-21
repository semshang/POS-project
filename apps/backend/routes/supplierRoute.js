const express = require("express");
const { addSupplier, getSuppliers, updateSupplier, deleteSupplier } = require("../controllers/supplierController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { addSupplierSchema, updateSupplierSchema } = require("../utils/validators");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", checkPermission("InventoryManagement", "Create"), validateBody(addSupplierSchema), addSupplier);
router.get("/", getSuppliers);
router.put("/:id", checkPermission("InventoryManagement", "Edit"), validateBody(updateSupplierSchema), updateSupplier);
router.delete("/:id", checkPermission("InventoryManagement", "Delete"), deleteSupplier);

module.exports = router;
