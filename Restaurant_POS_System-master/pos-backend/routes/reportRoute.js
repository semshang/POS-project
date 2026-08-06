const express = require('express');
const router = express.Router();
const { isVerifiedUser } = require('../middlewares/tokenVerification');
const { checkRole } = require('../middlewares/rbacMiddleware');
const { getDashboardReports, getSalesReport, getExportReport } = require('../controllers/reportController');

// All report endpoints require authentication and Manager+ role
router.use(isVerifiedUser);
router.use(checkRole(['Owner', 'Admin', 'Manager']));


// GET /api/reports/dashboard
router.get('/dashboard', getDashboardReports);

// GET /api/reports/sales
router.get('/sales', getSalesReport);

// GET /api/reports/export (Admin/Owner only)
router.get('/export', getExportReport);

module.exports = router;
