const express = require("express");
const router = express.Router();
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkRole } = require('../middlewares/rbacMiddleware');
const { getAllPayments } = require("../controllers/paymentController");

// Require Owner/Admin/Manager for creating payments
router.route("/all").get(isVerifiedUser, checkRole(['Owner', 'Admin', 'Manager', 'Cashier']), getAllPayments);

module.exports = router;