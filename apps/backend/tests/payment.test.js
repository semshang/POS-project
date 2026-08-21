"use strict";

// Test environment must be configured BEFORE requiring app.js.
// Uses a dedicated local database (mongod on 127.0.0.1) that is dropped
// when the suite finishes. dotenv in app.js will NOT override these.
process.env.NODE_ENV = "test";
process.env.PORT = "4100";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/sem_pos_payment_test";
process.env.JWT_SECRET = "test-jwt-secret-that-is-at-least-32-characters-long";

const request = require("supertest");
const mongoose = require("mongoose");

const Outlet = require("../models/outletModel");
const Role = require("../models/roleModel");
const User = require("../models/userModel");
const Order = require("../models/orderModel");
const Payment = require("../models/paymentModel");

const PASSWORD = "password123";

let app;
let server;
let outletA, outletB;
let ownerAToken, ownerBToken, kitchenAToken, floatingToken;
let ownerAId;

const auth = (token) => ({ Authorization: `Bearer ${token}` });

const makeOrder = async (outletId, overrides = {}) =>
  Order.create({
    customerDetails: { name: "Test Guest", phone: "9800000000", guests: 2 },
    orderType: "Take Away",
    orderStatus: "Served",
    bills: { total: 1000, tax: 130, totalWithTax: 1130, discount: 0 },
    items: [
      {
        itemId: "test-item-1",
        name: "Test Item",
        pricePerQuantity: 1000,
        quantity: 1,
        price: 1000,
      },
    ],
    outlet: outletId,
    ...overrides,
  });

const loginUser = async (email) => {
  const res = await request(app)
    .post("/api/user/login")
    .send({ email, password: PASSWORD });
  if (!res.body.token) throw new Error(`Login failed for ${email}: ${JSON.stringify(res.body).slice(0, 200)}`);
  return res.body.token;
};

beforeAll(async () => {
  // app.js assigns module.exports from inside the server.listen callback,
  // so poll the module cache until the app handle appears.
  require("../app");
  const mod = require.cache[require.resolve("../app")];
  for (let i = 0; i < 60 && !(mod.exports && mod.exports.app); i++) {
    await new Promise((r) => setTimeout(r, 250));
  }
  app = mod.exports && mod.exports.app;
  server = mod.exports && mod.exports.server;
  if (!app) throw new Error("Backend app failed to start for tests");

  await mongoose.connection.dropDatabase();

  outletA = await Outlet.create({ name: "Resort A (Payment Test)", type: "restaurant" });
  outletB = await Outlet.create({ name: "Resort B (Payment Test)", type: "restaurant" });

  const roleOwnerA = await Role.create({ name: "Owner", outlet: outletA._id, isSystem: true });
  const roleOwnerB = await Role.create({ name: "Owner", outlet: outletB._id, isSystem: true });
  const roleKitchenA = await Role.create({ name: "Kitchen Staff", outlet: outletA._id, isSystem: true });

  const makeUser = (name, email, role, outlet) =>
    User.create({
      name,
      username: email.split("@")[0],
      email,
      phone: 9800000000,
      password: PASSWORD,
      role,
      outlet,
      isEnabled: true,
    });

  const ownerA = await makeUser("Owner A", "owner.a@pos-test.local", roleOwnerA._id, outletA._id);
  ownerAId = ownerA._id;
  await makeUser("Owner B", "owner.b@pos-test.local", roleOwnerB._id, outletB._id);
  await makeUser("Kitchen A", "kitchen.a@pos-test.local", roleKitchenA._id, outletA._id);

  // Login rate limiter is 5 attempts / 15 min — exactly 4 logins here.
  ownerAToken = await loginUser("owner.a@pos-test.local");
  ownerBToken = await loginUser("owner.b@pos-test.local");
  kitchenAToken = await loginUser("kitchen.a@pos-test.local");

  // Outlet-less operational user (has a role but no outlet) — Case A: must
  // be rejected by every payment endpoint rather than fall through to an
  // unscoped query.
  const floatingRole = await Role.create({ name: "Manager", outlet: null, isSystem: true });
  await makeUser("No Outlet", "floating@pos-test.local", floatingRole._id, null);
  floatingToken = await loginUser("floating@pos-test.local");
}, 120000);

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  }
  if (server) await new Promise((r) => server.close(r));
});

describe("Cash payment settlement (POST /api/payment/cash)", () => {
  test("1. Valid cash payment succeeds, creates a record, and completes the order", async () => {
    const order = await makeOrder(outletA._id);

    const res = await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: order._id.toString() });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.payment.amount).toBe(1130);
    expect(res.body.data.payment.method).toBe("Cash");
    expect(res.body.data.order.paymentStatus).toBe("Paid");
    expect(res.body.data.order.orderStatus).toBe("Completed");
    expect(res.body.data.order.completedAt).toBeTruthy();
  });

  test("2. Client-supplied amount is rejected (amount is server-authoritative)", async () => {
    const order = await makeOrder(outletA._id);

    const res = await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: order._id.toString(), amount: 1 });

    expect(res.status).toBe(400);
    const payments = await Payment.find({ order: order._id });
    expect(payments.length).toBe(0);
    const stillUnpaid = await Order.findById(order._id);
    expect(stillUnpaid.paymentStatus).toBe("Pending");
  });

  test("3. Non-existent order is rejected", async () => {
    const ghost = new mongoose.Types.ObjectId();
    const res = await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: ghost.toString() });

    expect(res.status).toBe(404);
  });

  test("4. Order from another outlet is rejected (tenant isolation)", async () => {
    const orderB = await makeOrder(outletB._id);

    const res = await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: orderB._id.toString() });

    expect(res.status).toBe(404);
    const payments = await Payment.find({ order: orderB._id });
    expect(payments.length).toBe(0);
    const untouched = await Order.findById(orderB._id);
    expect(untouched.paymentStatus).toBe("Pending");
  });

  test("5. Already-paid order cannot be paid again", async () => {
    const order = await makeOrder(outletA._id);

    const first = await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: order._id.toString() });
    expect(first.status).toBe(201);

    const second = await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: order._id.toString() });

    expect(second.status).toBe(409);
    const payments = await Payment.find({ order: order._id, status: "Completed" });
    expect(payments.length).toBe(1);
  });

  test("6. Payment record contains full audit fields", async () => {
    const order = await makeOrder(outletA._id);

    await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: order._id.toString() });

    const p = await Payment.findOne({ order: order._id });
    expect(p).toBeTruthy();
    expect(p.outlet.toString()).toBe(outletA._id.toString());
    expect(p.order.toString()).toBe(order._id.toString());
    expect(p.amount).toBe(1130);
    expect(p.method).toBe("Cash");
    expect(p.status).toBe("Completed");
    expect(p.createdBy.toString()).toBe(ownerAId.toString());
    expect(p.createdAt).toBeTruthy();
    expect(p.updatedAt).toBeTruthy();
  });

  test("7. Order becomes Completed only after successful payment", async () => {
    const order = await makeOrder(outletA._id, { orderStatus: "Served" });
    expect(order.paymentStatus).toBe("Pending");

    await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: order._id.toString() });

    const after = await Order.findById(order._id);
    expect(after.orderStatus).toBe("Completed");
    expect(after.paymentStatus).toBe("Paid");
  });

  test("8. Failed payment does not complete the order", async () => {
    const order = await makeOrder(outletA._id);

    // Unsupported method forces a failure before any state change.
    const res = await request(app)
      .put(`/api/order/${order._id}`)
      .set(auth(ownerAToken))
      .send({ orderStatus: "Completed", paymentStatus: "Paid", payments: [{ method: "eSewa", amount: 1130 }] });

    expect(res.status).toBe(400);
    const after = await Order.findById(order._id);
    expect(after.paymentStatus).toBe("Pending");
    expect(after.orderStatus).not.toBe("Completed");
    const payments = await Payment.find({ order: order._id });
    expect(payments.length).toBe(0);
  });

  test("9. Repeated payment request with same clientRequestId does not duplicate", async () => {
    const order = await makeOrder(outletA._id);
    const idemKey = `test-idem-${Date.now()}`;

    const first = await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: order._id.toString(), clientRequestId: idemKey });
    expect(first.status).toBe(201);

    const retry = await request(app)
      .post("/api/payment/cash")
      .set(auth(ownerAToken))
      .send({ orderId: order._id.toString(), clientRequestId: idemKey });
    expect(retry.status).toBe(200);
    expect(retry.body.data.payment._id).toBe(first.body.data.payment._id);

    const payments = await Payment.find({ order: order._id });
    expect(payments.length).toBe(1);
  });

  test("10a. Request without a token is rejected", async () => {
    const order = await makeOrder(outletA._id);
    const res = await request(app)
      .post("/api/payment/cash")
      .send({ orderId: order._id.toString() });
    expect(res.status).toBe(401);
  });

  test("10b. Kitchen role cannot take payments", async () => {
    const order = await makeOrder(outletA._id);
    const res = await request(app)
      .post("/api/payment/cash")
      .set(auth(kitchenAToken))
      .send({ orderId: order._id.toString() });
    expect(res.status).toBe(403);
    const payments = await Payment.find({ order: order._id });
    expect(payments.length).toBe(0);
  });
});

describe("Order-update payment bridge (PUT /api/order/:id — legacy client compatibility)", () => {
  test("11. Legacy checkout payload settles through real payments; client amount ignored", async () => {
    const order = await makeOrder(outletA._id);

    // Exactly what the mobile app sends today (MenuScreen/OrdersScreen).
    const res = await request(app)
      .put(`/api/order/${order._id}`)
      .set(auth(ownerAToken))
      .send({
        orderStatus: "Completed",
        paymentStatus: "Paid",
        payments: [{ method: "Cash", amount: 1 }], // tampered amount must be ignored
      });

    expect(res.status).toBe(200);
    expect(res.body.data.paymentStatus).toBe("Paid");
    expect(res.body.data.orderStatus).toBe("Completed");

    const p = await Payment.findOne({ order: order._id });
    expect(p).toBeTruthy();
    expect(p.amount).toBe(1130); // server-computed, not the client's 1
    expect(p.method).toBe("Cash");
  });

  test("12. Completion without payment does NOT mark the order paid (client trust removed)", async () => {
    const order = await makeOrder(outletA._id);

    const res = await request(app)
      .put(`/api/order/${order._id}`)
      .set(auth(ownerAToken))
      .send({ orderStatus: "Completed", paymentStatus: "Paid" });

    expect(res.status).toBe(200);
    expect(res.body.data.orderStatus).toBe("Completed");
    expect(res.body.data.paymentStatus).toBe("Pending"); // server refuses the client's 'Paid'

    const payments = await Payment.find({ order: order._id });
    expect(payments.length).toBe(0);
  });

  test("13. Double-tap checkout on an already-paid order returns the order without a second payment", async () => {
    const order = await makeOrder(outletA._id);

    const first = await request(app)
      .put(`/api/order/${order._id}`)
      .set(auth(ownerAToken))
      .send({ orderStatus: "Completed", paymentStatus: "Paid", payments: [{ method: "Cash", amount: 1130 }] });
    expect(first.status).toBe(200);

    const second = await request(app)
      .put(`/api/order/${order._id}`)
      .set(auth(ownerAToken))
      .send({ orderStatus: "Completed", paymentStatus: "Paid", payments: [{ method: "Cash", amount: 1130 }] });
    expect(second.status).toBe(200);

    const payments = await Payment.find({ order: order._id, status: "Completed" });
    expect(payments.length).toBe(1);
  });
});

describe("Payment endpoint outlet isolation", () => {
  test("14. Outlet A user sees only Outlet A payments; Outlet B user sees only Outlet B payments", async () => {
    const orderA = await makeOrder(outletA._id);
    const orderB = await makeOrder(outletB._id);

    await request(app).post("/api/payment/cash").set(auth(ownerAToken)).send({ orderId: orderA._id.toString() });
    await request(app).post("/api/payment/cash").set(auth(ownerBToken)).send({ orderId: orderB._id.toString() });

    const resA = await request(app).get("/api/payment/all").set(auth(ownerAToken));
    expect(resA.status).toBe(200);
    expect(resA.body.data.some((p) => p.orderId?.toString() === orderA._id.toString())).toBe(true);
    expect(resA.body.data.some((p) => p.orderId?.toString() === orderB._id.toString())).toBe(false);

    const resB = await request(app).get("/api/payment/all").set(auth(ownerBToken));
    expect(resB.status).toBe(200);
    expect(resB.body.data.some((p) => p.orderId?.toString() === orderB._id.toString())).toBe(true);
    expect(resB.body.data.some((p) => p.orderId?.toString() === orderA._id.toString())).toBe(false);
  });

  test("15. Outlet-less operational user is rejected on every payment endpoint", async () => {
    const orderA = await makeOrder(outletA._id);

    const list = await request(app).get("/api/payment/all").set(auth(floatingToken));
    expect([400, 403]).toContain(list.status);
    expect(list.body.data).toBeUndefined();

    const pay = await request(app)
      .post("/api/payment/cash")
      .set(auth(floatingToken))
      .send({ orderId: orderA._id.toString() });
    expect([400, 403]).toContain(pay.status);

    const methods = await request(app).get("/api/payment-method").set(auth(floatingToken));
    expect([400, 403]).toContain(methods.status);
    expect(methods.body.data).toBeUndefined();

    // Nothing was created or leaked.
    expect(await Payment.find({ order: orderA._id }).countDocuments()).toBe(0);
  });

  test("16. Payment-method CRUD is outlet-scoped (update from another outlet 404s)", async () => {
    // Owner A creates a QR method in Outlet A.
    const created = await request(app)
      .post("/api/payment-method")
      .set(auth(ownerAToken))
      .send({ name: "Outlet A QR", description: "test" });
    expect(created.status).toBe(201);
    const methodId = created.body.data._id;

    // Owner B cannot update or delete Outlet A's method.
    const update = await request(app)
      .put(`/api/payment-method/${methodId}`)
      .set(auth(ownerBToken))
      .send({ name: "Hijacked" });
    expect(update.status).toBe(404);

    const remove = await request(app)
      .delete(`/api/payment-method/${methodId}`)
      .set(auth(ownerBToken));
    expect(remove.status).toBe(404);

    // And it still belongs to Outlet A, unmodified.
    const still = await request(app).get("/api/payment-method").set(auth(ownerAToken));
    expect(still.status).toBe(200);
    const found = still.body.data.find((m) => m._id === methodId);
    expect(found).toBeTruthy();
    expect(found.name).toBe("Outlet A QR");
  });
});
