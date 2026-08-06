const express = require('express');
const router = express.Router();
const syncController = require('../controllers/syncController');
const { isVerifiedUser } = require('../middlewares/tokenVerification');

// POST /api/sync
// Receives an array of queued offline actions
router.post('/', isVerifiedUser, syncController.processBulkSync);

module.exports = router;
