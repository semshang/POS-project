const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
    customerDetails: {
        name: { type: String, required: true },
        phone: { type: String, required: true },
        guests: { type: Number, required: true },
    },
    orderType: {
        type: String,
        enum: ['Room Service', 'Take Away', 'Delivery', 'Reservation', 'Future'],
        default: 'Room Service'
    },
    orderStatus: {
        type: String,
        enum: ['New', 'Accepted', 'Preparing', 'Ready', 'Served', 'Completed', 'Paid', 'Cancelled', 'Hold', 'Finished', 'In Progress'],
        default: 'New'
    },
    orderDate: {
        type: Date,
        default : Date.now
    },
    completedAt: {
        type: Date
    },
    paymentStatus: {
        type: String,
        enum: ['Pending', 'Paid', 'Refunded'],
        default: 'Pending'
    },
    priority: { type: Boolean, default: false },
    estimatedCompletionTime: { type: Date },
    waiterName: { type: String },
    notes: { type: String },
    specialNotes: { type: String },
    isDelayed: { type: Boolean, default: false },
    bills: {
        total: { type: Number, required: true },
        tax: { type: Number, required: true },
        totalWithTax: { type: Number, required: true },
        discount: { type: Number, default: 0 }
    },
    discounts: [{
        type: { type: String }, // e.g., VIP, Coupon
        amount: { type: Number },
        code: { type: String }
    }],
    items: [{
        itemId: { type: String, required: true },
        name: { type: String, required: true },
        pricePerQuantity: { type: Number, required: true },
        quantity: { type: Number, required: true },
        price: { type: Number, required: true },
        specialRequest: { type: String },
        status: { type: String, enum: ['Pending', 'Cooking', 'Ready'], default: 'Pending' },
        isCustom: { type: Boolean, default: false }
    }],
    room: { type: mongoose.Schema.Types.ObjectId, ref: "Room", index: true },
    roomNumber: { type: String },
    outlet: { type: mongoose.Schema.Types.ObjectId, ref: "Outlet", required: true, index: true },
    paymentMethod: String,
    payments: [{
        method: { type: String },
        amount: { type: Number }
    }],
    paymentData: {
        razorpay_order_id: String,
        razorpay_payment_id: String
    },
    clientRequestId: { type: String, trim: true, minlength: 1 }
}, { timestamps : true } );

orderSchema.index(
  { outlet: 1, clientRequestId: 1 }, 
  { unique: true, partialFilterExpression: { clientRequestId: { $exists: true, $type: "string" } } }
);

orderSchema.index({ outlet: 1, createdAt: -1 });
orderSchema.index({ 'paymentData.razorpay_order_id': 1 });

module.exports = mongoose.model("Order", orderSchema);