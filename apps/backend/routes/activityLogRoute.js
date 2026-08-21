const express = require('express');
const { getLogs } = require('../controllers/activityLogController');
const { isVerifiedUser } = require('../middlewares/tokenVerification');
const { checkRole } = require('../middlewares/rbacMiddleware');

const router = express.Router();

router.get('/', isVerifiedUser, checkRole(['Owner', 'Admin', 'Manager']), getLogs);

module.exports = router;
