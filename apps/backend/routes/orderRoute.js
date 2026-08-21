const express = require("express");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkRole } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { orderSchema } = require("../utils/validators");
const { addOrder, getOrderById, getOrders, updateOrder, updateItemStatus } = require("../controllers/orderController");

const router = express.Router();

// Apply auth check globally
router.use(isVerifiedUser);

router.route("/")
  .get(getOrders)
  .post(checkRole(["Owner", "Admin", "Outlet Manager", "Cashier", "Waiter"]), validateBody(orderSchema), addOrder);

router.route("/:id")
  .get(getOrderById)
  .put(checkRole(["Owner", "Admin", "Outlet Manager", "Cashier", "Waiter", "Kitchen Staff"]), updateOrder);
router.route("/:id/items/:itemId/status")
  .patch(checkRole(["Owner", "Admin", "Outlet Manager", "Kitchen Staff"]), updateItemStatus);

module.exports = router;