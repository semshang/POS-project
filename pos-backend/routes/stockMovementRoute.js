const express = require("express");
const { addStockMovement, getStockMovements } = require("../controllers/stockMovementController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { addStockMovementSchema } = require("../utils/validators");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", checkPermission("InventoryManagement", "Create"), validateBody(addStockMovementSchema), addStockMovement);
router.get("/", getStockMovements);

module.exports = router;
