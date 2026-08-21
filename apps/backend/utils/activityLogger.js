const ActivityLog = require('../models/activityLogModel');

/**
 * Logs an activity to the database
 * @param {Object} req - The Express request object (contains user and outlet)
 * @param {String} action - The action enum (e.g. 'ORDER_UPDATED')
 * @param {String} description - Human readable description
 * @param {String} module - The module enum (e.g. 'Orders')
 */
const logActivity = async (req, action, description, module, customOutletId = null) => {
    try {
        const userId = req.user ? req.user._id : null;
        const outletId = customOutletId || (req.user && req.user.outlet) || (req.body && req.body.outlet) || null;

        await ActivityLog.create({
            user: userId,
            action,
            description,
            module,
            outlet: outletId
        });
    } catch (error) {
        console.error('Failed to log activity:', error);
        // We do not throw the error because we don't want a logging failure to crash the main transaction
    }
};

module.exports = logActivity;
