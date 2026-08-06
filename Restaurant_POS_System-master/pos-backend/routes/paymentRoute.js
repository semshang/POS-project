const express = require("express");
const router = express.Router();
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkRole } = require('../middlewares/rbacMiddleware');
const { createOrder, verifyPayment, webHookVerification } = require("../controllers/paymentController");
 
// Require Owner/Admin/Manager for creating payments
router.route("/create-order").post(isVerifiedUser, checkRole(['Owner', 'Admin', 'Manager']), createOrder);
router.route("/verify-payment").post(isVerifiedUser, checkRole(['Owner', 'Admin', 'Manager']), verifyPayment);
router.route("/webhook-verification").post(webHookVerification); // Webhooks are unauthenticated

module.exports = router;