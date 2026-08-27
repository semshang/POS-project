const mongoose = require('mongoose');

const activityLogSchema = new mongoose.Schema({
    user: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'User',
        required: false
    },
    action: {
        type: String,
        required: true,
        enum: [
            'ORDER_CREATED', 'ORDER_UPDATED', 'ORDER_CANCELLED',
            'ROOM_UPDATED', 'ROOM_PRICING_CHANGED',
            'PAYMENT_PROCESSED', 'PAYMENT_EDITED',
            'RESERVATION_CREATED', 'RESERVATION_UPDATED', 'RESERVATION_CANCELLED',
            'INVENTORY_UPDATED', 'STOCK_ADDED', 'STOCK_REDUCED',
            'MENU_UPDATED', 'STAFF_UPDATED',
            'CUSTOMER_ADDED', 'CUSTOMER_UPDATED', 'CUSTOMER_DELETED',
            'ROLE_CREATED', 'ROLE_UPDATED', 'ROLE_DELETED', 'OTHER'
        ]
    },
    description: {
        type: String,
        required: true
    },
    module: {
        type: String,
        required: true,
        enum: ['Orders', 'Rooms', 'Payments', 'Reservations', 'Inventory', 'Menu', 'HR', 'Customer', 'System']
    },
    outlet: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Outlet',
        required: false
    },
    createdAt: {
        type: Date,
        default: Date.now,
        expires: '30d' // Automatically delete logs older than 30 days
    }
});

module.exports = mongoose.model('ActivityLog', activityLogSchema);
