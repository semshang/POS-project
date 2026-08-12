const express = require("express");
const router = express.Router();
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkRole } = require('../middlewares/rbacMiddleware');
const { createOrder, verifyPayment, webHookVerification, getAllPayments } = require("../controllers/paymentController");
const { validateBody } = require("../middlewares/validationMiddleware");
const { createPaymentOrderSchema, verifyPaymentSchema } = require("../utils/validators");
 
// Require Owner/Admin/Manager for creating payments
router.route("/all").get(isVerifiedUser, checkRole(['Owner', 'Admin', 'Manager', 'Cashier']), getAllPayments);
router.route("/create-order").post(isVerifiedUser, checkRole(['Owner', 'Admin', 'Manager']), validateBody(createPaymentOrderSchema), createOrder);
router.route("/verify-payment").post(isVerifiedUser, checkRole(['Owner', 'Admin', 'Manager']), validateBody(verifyPaymentSchema), verifyPayment);
router.route("/webhook-verification").post(webHookVerification); // Webhooks are unauthenticated

module.exports = router;