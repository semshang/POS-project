const express = require("express");
const { addSupplier, getSuppliers, updateSupplier, deleteSupplier } = require("../controllers/supplierController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", addSupplier);
router.get("/", getSuppliers);
router.put("/:id", updateSupplier);
router.delete("/:id", deleteSupplier);

module.exports = router;
