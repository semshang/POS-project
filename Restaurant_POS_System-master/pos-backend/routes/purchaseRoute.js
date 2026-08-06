const express = require("express");
const { addPurchase, getPurchases, updatePurchase, deletePurchase } = require("../controllers/purchaseController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", addPurchase);
router.get("/", getPurchases);
router.put("/:id", updatePurchase);
router.delete("/:id", deletePurchase);

module.exports = router;
