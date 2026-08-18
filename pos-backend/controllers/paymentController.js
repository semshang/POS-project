const Razorpay = require("razorpay");
const config = require("../config/config");
const crypto = require("crypto");
const Payment = require("../models/paymentModel");
const Order = require("../models/orderModel");
const createHttpError = require("http-errors");

const createOrder = async (req, res, next) => {
  const razorpay = new Razorpay({
    key_id: config.razorpayKeyId,
    key_secret: config.razorpaySecretKey,
  });

  try {
    const { amount } = req.body;
    const options = {
      amount: amount * 100, // Amount in paisa (1 INR = 100 paisa)
      currency: "INR",
      receipt: `receipt_${Date.now()}`,
    };

    const order = await razorpay.orders.create(options);
    res.status(200).json({ success: true, order });
  } catch (error) {
    console.log(error);
    next(error);
  }
};

const verifyPayment = async (req, res, next) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } =
      req.body;

    const expectedSignature = crypto
      .createHmac("sha256", config.razorpaySecretKey)
      .update(razorpay_order_id + "|" + razorpay_payment_id)
      .digest("hex");

    let isValid = false;
    try {
      const expectedBuffer = Buffer.from(expectedSignature, "utf8");
      const signatureBuffer = Buffer.from(razorpay_signature, "utf8");
      if (expectedBuffer.length === signatureBuffer.length) {
        isValid = crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
      }
    } catch (e) {}

    if (isValid) {
      res.json({ success: true, message: "Payment verified successfully!" });
    } else {
      const error = createHttpError(400, "Payment verification failed!");
      return next(error);
    }
  } catch (error) {
    next(error);
  }
};

const webHookVerification = async (req, res, next) => {
  try {
    const secret = config.razorpyWebhookSecret;
    const signature = req.headers["x-razorpay-signature"];

    const body = JSON.stringify(req.body);

    // 🛑 Verify the signature
    const expectedSignature = crypto
      .createHmac("sha256", secret)
      .update(body)
      .digest("hex");

    let isValid = false;
    try {
      const expectedBuffer = Buffer.from(expectedSignature, "utf8");
      const signatureBuffer = Buffer.from(signature, "utf8");
      if (expectedBuffer.length === signatureBuffer.length) {
        isValid = crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
      }
    } catch (e) {}

    if (isValid) {
      console.log("✅ Webhook verified:", req.body);

      // ✅ Process payment (e.g., update DB, send confirmation email)
      if (req.body.event === "payment.captured") {
        const payment = req.body.payload.payment.entity;
        console.log(`💰 Payment Captured: ${payment.amount / 100} INR`);

        // Add Payment Details in Database
        const newPayment = new Payment({
          paymentId: payment.id,
          orderId: payment.order_id,
          amount: payment.amount / 100,
          currency: payment.currency,
          status: payment.status,
          method: payment.method,
          email: payment.email,
          contact: payment.contact,
          createdAt: new Date(payment.created_at * 1000) 
        })

        try {
          await newPayment.save();
        } catch (saveError) {
          if (saveError.code === 11000 && saveError.keyPattern?.paymentId) {
            console.log(`ℹ️ Idempotent processing: Payment ${payment.id} already exists`);
          } else {
            throw saveError;
          }
        }
      }

      res.json({ success: true });
    } else {
      const error = createHttpError(400, "❌ Invalid Signature!");
      return next(error);
    }
  } catch (error) {
    next(error);
  }
};

const getAllPayments = async (req, res, next) => {
  try {
    const filter = { paymentStatus: 'Paid' };
    if (req.user.outlet) {
      filter.outlet = req.user.outlet;
    }
    const orders = await Order.find(filter).sort({ completedAt: -1, createdAt: -1 });
    
    // Map orders to the payment format expected by the frontend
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

module.exports = { createOrder, verifyPayment, webHookVerification, getAllPayments };
