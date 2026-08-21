const createHttpError = require("http-errors");
const mongoose = require("mongoose");
const Order = require("../models/orderModel");
const Payment = require("../models/paymentModel");

// Methods the server itself can settle. Online gateways (eSewa/Khalti/
// FonePay/QR) require server-side verification that does not exist yet, so
// they must be rejected rather than trusted from a client confirmation.
const SETTLEABLE_METHODS = ["Cash", "Room Bill"];

const withSession = (session) => (session ? { session } : {});

/**
 * Settles an order payment in a server-authoritative way.
 *
 * - The amount is ALWAYS computed from the order's bills minus prior
 *   completed payments; it is never accepted from the caller's client.
 * - Marks the order Paid + Completed via a conditional update so a
 *   concurrent settlement cannot pay the same order twice.
 * - When MongoDB supports transactions, the payment insert and the order
 *   claim run inside one transaction. On standalone MongoDB the payment is
 *   inserted first and voided if the claim loses a race, so a failure can
 *   never leave an order marked Paid without a payment record.
 *
 * Accepts either `orderId` (validated against outletId) or a pre-loaded
 * `order` document, and an optional mongoose `session` so callers that
 * already run a transaction (reservation checkout) can participate in it.
 *
 * Returns { payment, order, newlyCompleted, idempotentReplay }.
 */
async function settleOrderPayment({
    orderId,
    order: providedOrder,
    method,
    userId,
    outletId,
    clientRequestId,
    session: providedSession,
    app,
}) {
    if (!SETTLEABLE_METHODS.includes(method)) {
        throw createHttpError(
            400,
            `Payment method '${method}' cannot be confirmed by the server. ` +
                `Only Cash and Room Bill settlements are supported; online payment verification is not implemented.`
        );
    }
    if (!userId) {
        throw createHttpError(403, "Payment settlement requires an authenticated user.");
    }
    if (!outletId) {
        throw createHttpError(403, "User is not assigned to any tenant/outlet.");
    }

    const ownsSession =
        !providedSession && app && app.get("supportsTransactions") === true;
    const session = providedSession || (ownsSession ? await mongoose.startSession() : null);

    const args = { orderId, order: providedOrder, method, userId, outletId, clientRequestId, session };

    try {
        if (ownsSession && session) {
            let result;
            await session.withTransaction(async () => {
                result = await _settle(args);
            });
            return result;
        }
        return await _settle(args);
    } finally {
        if (ownsSession && session) session.endSession();
    }
}

async function _settle({ orderId, order: providedOrder, method, userId, outletId, clientRequestId, session }) {
    // Idempotent replay: a retry carrying the same clientRequestId returns
    // the original payment instead of creating a duplicate.
    if (clientRequestId) {
        const existing = await Payment.findOne({ outlet: outletId, clientRequestId }).session(session || null);
        if (existing) {
            const order = await Order.findById(existing.order).session(session || null);
            return { payment: existing, order, newlyCompleted: false, idempotentReplay: true };
        }
    }

    const order = providedOrder || await Order.findOne({ _id: orderId, outlet: outletId }).session(session || null);
    if (!order) {
        throw createHttpError(404, "Order not found or does not belong to your outlet.");
    }
    if (order.paymentStatus === "Paid") {
        throw createHttpError(409, "Order is already paid.");
    }
    if (order.orderStatus === "Cancelled") {
        throw createHttpError(400, "Cancelled orders cannot be settled.");
    }

    const priorPayments = await Payment.find({ order: order._id, status: "Completed" }).session(session || null);
    const alreadyPaid = priorPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
    const outstanding =
        Math.round(((order.bills?.totalWithTax || 0) - alreadyPaid) * 100) / 100;

    if (outstanding <= 0) {
        // Prior completed payments already cover the order but the order was
        // never flagged (e.g. crash between insert and claim). Self-heal by
        // claiming the order without creating another payment.
        const healed = await claimOrderCompletion({ order, method, amount: 0, session });
        if (!healed) throw createHttpError(409, "Order was already paid by another request.");
        return {
            payment: priorPayments[priorPayments.length - 1] || null,
            order: healed.order,
            newlyCompleted: healed.newlyCompleted,
            idempotentReplay: true,
        };
    }

    // Insert the payment record first: on the standalone fallback a failure
    // here leaves the order untouched, and a crash after this point is
    // repaired by the outstanding <= 0 self-heal above on retry.
    let payment;
    try {
        const created = await Payment.create(
            [
                {
                    order: order._id,
                    outlet: order.outlet,
                    amount: outstanding,
                    currency: "NPR",
                    method,
                    status: "Completed",
                    createdBy: userId,
                    clientRequestId: clientRequestId || undefined,
                },
            ],
            withSession(session)
        );
        payment = created[0];
    } catch (err) {
        if (err.code === 11000 && clientRequestId) {
            const existing = await Payment.findOne({ outlet: outletId, clientRequestId });
            if (existing) {
                return { payment: existing, order, newlyCompleted: false, idempotentReplay: true };
            }
        }
        throw err;
    }

    const claimed = await claimOrderCompletion({ order, method, amount: outstanding, session });
    if (!claimed) {
        if (!session) {
            // Standalone fallback compensation: void the payment so reports
            // never count money for an order settled by a concurrent request.
            await Payment.updateOne(
                { _id: payment._id },
                { $set: { status: "Void", notes: "Voided: concurrent settlement won the order claim." } }
            );
        }
        throw createHttpError(409, "Order was already paid by another request.");
    }

    return { payment, order: claimed.order, newlyCompleted: claimed.newlyCompleted, idempotentReplay: false };
}

/**
 * Atomically transitions an order to Paid/Completed. The conditional
 * `paymentStatus: { $ne: "Paid" }` filter is the race guard: only ONE
 * concurrent caller can ever succeed for a given order.
 */
async function claimOrderCompletion({ order, method, amount, session }) {
    const prevStatus = order.orderStatus;
    const updated = await Order.findOneAndUpdate(
        { _id: order._id, outlet: order.outlet, paymentStatus: { $ne: "Paid" } },
        {
            $set: {
                paymentStatus: "Paid",
                orderStatus: "Completed",
                completedAt: new Date(),
            },
            $push: {
                payments: { method, amount },
            },
        },
        { new: true, ...withSession(session) }
    );
    if (!updated) return null;
    return { order: updated, newlyCompleted: prevStatus !== "Completed" };
}

module.exports = { settleOrderPayment, SETTLEABLE_METHODS };
