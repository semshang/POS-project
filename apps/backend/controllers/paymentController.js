const mongoose = require("mongoose");
const createHttpError = require("http-errors");
const Order = require("../models/orderModel");

const getAllPayments = async (req, res, next) => {
  try {
    const filter = { paymentStatus: 'Paid' };
    if (req.user.outlet) {
      filter.outlet = req.user.outlet;
    }
    const orders = await Order.find(filter).sort({ completedAt: -1, createdAt: -1 });
    
    const payments = orders.map(order => ({
      _id: order._id,
      date: order.completedAt || order.createdAt,
      order: `#ORD-${order._id.toString().slice(-5).toUpperCase()}`,
      customer: order.customerDetails?.name || 'Walk-in',
      method: order.paymentMethod || 'Unknown',
      amount: order.bills?.totalWithTax || 0,
      status: order.paymentStatus
    }));

    res.status(200).json({ success: true, data: payments });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllPayments };
