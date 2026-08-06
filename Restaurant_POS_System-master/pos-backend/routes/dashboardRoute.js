const express = require("express");
const router = express.Router();
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { getDashboardSummary } = require("../controllers/dashboardController");

router.use(isVerifiedUser);
router.get("/", getDashboardSummary);

module.exports = router;
