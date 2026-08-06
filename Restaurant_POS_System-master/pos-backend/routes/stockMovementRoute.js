const express = require("express");
const { addStockMovement, getStockMovements } = require("../controllers/stockMovementController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", addStockMovement);
router.get("/", getStockMovements);

module.exports = router;
