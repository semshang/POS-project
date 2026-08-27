"use strict";

// End-to-end smoke test for the Business Settings flows the mobile
// BusinessSettingsScreen depends on. Boots the real Express app + middleware
// against a dedicated local Mongo database that is dropped when finished.
// Must be run in ISOLATION (its own jest process) so its env vars are the ones
// app.js connects with:
//   npx jest tests/smoke.staff-settings.test.js --runInBand --forceExit --detectOpenHandles
process.env.NODE_ENV = "test";
process.env.PORT = "4200";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/sem_pos_smoke_test";
process.env.JWT_SECRET = "test-jwt-secret-that-is-at-least-32-characters-long";

const request = require("supertest");
const mongoose = require("mongoose");

const Outlet = require("../models/outletModel");
const Role = require("../models/roleModel");
const User = require("../models/userModel");

const PASSWORD = "password123";
const auth = (token) => ({ Authorization: `Bearer ${token}` });

let app, server;
let outletA, outletB;
let ownerAToken;

const loginUser = async (email, password = PASSWORD) =>
  request(app).post("/api/user/login").send({ email, password });

beforeAll(async () => {
  require("../app");
  const mod = require.cache[require.resolve("../app")];
  for (let i = 0; i < 60 && !(mod.exports && mod.exports.app); i++) {
    await new Promise((r) => setTimeout(r, 250));
  }
  app = mod.exports && mod.exports.app;
  server = mod.exports && mod.exports.server;
  if (!app) throw new Error("Backend app failed to start for smoke test");

  await mongoose.connection.dropDatabase();

  outletA = await Outlet.create({ name: "Smoke Resort A", type: "restaurant" });
  outletB = await Outlet.create({ name: "Smoke Resort B", type: "restaurant" });

  const roleOwnerA = await Role.create({ name: "Owner", outlet: outletA._id, isSystem: true });

  await User.create({
    name: "Owner A", username: "owner.a", email: "owner.a@pos-test.local",
    phone: 9800000000, password: PASSWORD, role: roleOwnerA._id, outlet: outletA._id, isEnabled: true,
  });

  const res = await loginUser("owner.a@pos-test.local");
  ownerAToken = res.body.token;
  if (!ownerAToken) throw new Error("Owner A login failed: " + JSON.stringify(res.body).slice(0, 200));
}, 120000);

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase().catch(() => {});
    await mongoose.disconnect();
  }
  if (server) await new Promise((r) => server.close(r));
});

describe("Role picker source (GET /api/role)", () => {
  test("returns a non-empty array so the role management screens can populate", async () => {
    const res = await request(app).get("/api/role").set(auth(ownerAToken));
    expect(res.status).toBe(200);
    const roles = res.body.data || res.body.roles || res.body;
    expect(Array.isArray(roles)).toBe(true);
    expect(roles.length).toBeGreaterThan(0);
  });
});

describe("Business Settings: tax (PUT /api/outlet/:id -> GET /api/outlet/settings)", () => {
  test("updating taxProfile persists and reads back through the settings endpoint", async () => {
    const put = await request(app)
      .put(`/api/outlet/${outletA._id}`)
      .set(auth(ownerAToken))
      .send({ taxProfile: { vat: 13, serviceCharge: 10 } });
    expect(put.status).toBe(200);

    const get = await request(app).get("/api/outlet/settings").set(auth(ownerAToken));
    expect(get.status).toBe(200);
    expect(get.body.data.taxProfile.vat).toBe(13);
    expect(get.body.data.taxProfile.serviceCharge).toBe(10);
  });
});

describe("Business Settings: receipt footer (PUT /api/outlet/settings round-trip)", () => {
  test("updating branding.receiptFooter persists and reads back", async () => {
    const footer = "Thank you for staying with us!";
    const put = await request(app)
      .put("/api/outlet/settings")
      .set(auth(ownerAToken))
      .send({ branding: { receiptFooter: footer } });
    expect(put.status).toBe(200);

    const get = await request(app).get("/api/outlet/settings").set(auth(ownerAToken));
    expect(get.status).toBe(200);
    expect(get.body.data.branding.receiptFooter).toBe(footer);
  });
});

describe("Cross-tenant outlet update is forbidden", () => {
  test("Owner A cannot update outlet B's tax profile (403)", async () => {
    const res = await request(app)
      .put(`/api/outlet/${outletB._id}`)
      .set(auth(ownerAToken))
      .send({ taxProfile: { vat: 1, serviceCharge: 1 } });
    expect(res.status).toBe(403);
  });
});
