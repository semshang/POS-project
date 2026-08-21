const createHttpError = require("http-errors");
const Payment = require("../models/paymentModel");
const { settleOrderPayment } = require("../services/orderPaymentService");
const { applyOrderCompletionEffects } = require("./orderController");
const logActivity = require("../utils/activityLogger");
const { cashPaymentSchema } = require("../utils/validators");

/**
 * POST /api/payment/cash
 * Records a cash payment for an order. The client supplies ONLY the order
 * id (and optionally a clientRequestId for idempotency) — the amount is
 * computed server-side from the order's authoritative bills, and the order
 * is marked Paid/Completed only if the payment record is successfully
 * created and claimed.
 */
const recordCashPayment = async (req, res, next) => {
  try {
    const parseResult = cashPaymentSchema.safeParse(req.body);
    if (!parseResult.success) {
      return next(createHttpError(400, parseResult.error.errors.map((e) => e.message).join(", ")));
    }
    req.body = parseResult.data;

    const settled = await settleOrderPayment({
      orderId: req.body.orderId,
      method: "Cash",
      userId: req.user._id,
      outletId: req.user.outlet,
      clientRequestId: req.body.clientRequestId,
      app: req.app,
    });

    // First-time completion triggers the same inventory / room-bill
    // side effects as completing an order through PUT /api/order/:id.
    if (settled.newlyCompleted) {
      await applyOrderCompletionEffects(settled.order, req);
    }

    const io = req.app.get("io");
    if (io) {
      io.to(settled.order.outlet.toString()).emit("orderUpdated", settled.order);
      io.to(settled.order.outlet.toString()).emit("paymentRecorded", settled.payment);
    }

    await logActivity(
      req,
      "PAYMENT_PROCESSED",
      `Cash payment of NPR ${settled.payment?.amount?.toFixed(2)} recorded for Order #${settled.order._id.toString().slice(-5)}`,
      "Payments"
    );

    res.status(settled.idempotentReplay ? 200 : 201).json({
      success: true,
      message: settled.idempotentReplay ? "Payment already recorded (idempotent)" : "Cash payment recorded",
      data: { payment: settled.payment, order: settled.order },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/payment/all
 * Returns real Payment records (not client-declared order flags).
 */
const getAllPayments = async (req, res, next) => {
  try {
    if (!req.user.outlet) {
      return next(createHttpError(400, "User is not assigned to any outlet."));
    }

    const payments = await Payment.find({ outlet: req.user.outlet, status: "Completed" })
      .sort({ createdAt: -1 })
      .populate("order", "customerDetails roomNumber orderType orderStatus paymentStatus bills")
      .populate("createdBy", "name email");

    const data = payments.map((p) => ({
      _id: p._id,
      date: p.createdAt,
      order: p.order ? `#ORD-${p.order._id.toString().slice(-5).toUpperCase()}` : "—",
      orderId: p.order?._id,
      customer: p.order?.customerDetails?.name || "Walk-in",
      method: p.method,
      amount: p.amount,
      currency: p.currency,
      status: p.status,
      acceptedBy: p.createdBy?.name || "Unknown",
    }));

    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

module.exports = { recordCashPayment, getAllPayments };
