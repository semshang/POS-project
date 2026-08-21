const ActivityLog = require('../models/activityLogModel');
const createHttpError = require('http-errors');

const getLogs = async (req, res, next) => {
    try {
        let { module, limit = 50, page = 1 } = req.query;
        limit = parseInt(limit);
        page = parseInt(page);
        if (isNaN(limit) || limit < 1) limit = 50;
        if (limit > 100) limit = 100;
        if (isNaN(page) || page < 1) page = 1;

        const filter = {};

        // Only owners and admins can view all. Managers can view their own outlet logs.
        if (req.user.roleName === 'Manager') {
            filter.outlet = req.user.outlet;
        } else if (req.user.roleName !== 'Owner' && req.user.roleName !== 'Admin') {
            return next(createHttpError(403, 'Not authorized to view activity logs.'));
        }

        if (module) {
            filter.module = module;
        }

        const skip = (page - 1) * limit;

        const logs = await ActivityLog.find(filter)
            .populate('user', 'name role')
            .populate('outlet', 'name')
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit);

        const total = await ActivityLog.countDocuments(filter);

        res.status(200).json({
            success: true,
            data: logs,
            pagination: {
                total,
                page: parseInt(page),
                pages: Math.ceil(total / limit)
            }
        });
    } catch (error) {
        next(error);
    }
};

module.exports = { getLogs };
