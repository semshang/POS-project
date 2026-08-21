const express = require("express");
const router = express.Router();
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkRole } = require('../middlewares/rbacMiddleware');
const { validateBody } = require("../middlewares/validationMiddleware");
const { cashPaymentSchema } = require("../utils/validators");
const { recordCashPayment, getAllPayments } = require("../controllers/paymentController");

router.use(isVerifiedUser);

// Same role set that may write orders may settle cash payments (Kitchen is
// deliberately excluded from taking payments).
router.route("/cash").post(
  checkRole(["Owner", "Admin", "Outlet Manager", "Cashier", "Waiter"]),
  validateBody(cashPaymentSchema),
  recordCashPayment
);

// Require Owner/Admin/Manager/Cashier for listing payments
router.route("/all").get(checkRole(['Owner', 'Admin', 'Manager', 'Cashier']), getAllPayments);

module.exports = router;
