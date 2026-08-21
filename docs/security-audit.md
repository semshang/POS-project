# SEM-POS Security Audit Report

## Executive Summary
A comprehensive security audit of the `pos-backend`, `pos-mobile`, and `MongoDB` system was conducted. The audit reveals critical systemic vulnerabilities across authentication, authorization, multi-tenant isolation, socket communications, and payment workflows. 

**Conclusion:** The backend cannot safely be exposed to real resort customers in its current state.

---

## Security Score

| Category | Rating |
| :--- | :--- |
| Authentication | CRITICAL RISK |
| Authorization | CRITICAL RISK |
| Tenant Isolation | CRITICAL RISK |
| Input Validation | MEDIUM RISK |
| Rate Limiting | HIGH RISK |
| CORS/Headers | MEDIUM RISK |
| Uploads | HIGH RISK |
| Socket.IO | CRITICAL RISK |
| Orders | HIGH RISK |
| Payments | CRITICAL RISK |
| Reservations | HIGH RISK |
| Inventory | HIGH RISK |
| Secrets | CRITICAL RISK |
| Error Handling | HIGH RISK |
| Dependencies | HIGH RISK |
| Logging | LOW RISK |

---

## 🔴 CRITICAL FINDINGS

### 1. Client-Side Payment Verification (Order Status Manipulation)
**Severity:** CRITICAL
**File:** `pos-mobile/src/screens/main/MenuScreen.tsx` (Line ~135)
**Problem:** The mobile app manually updates the order status to "Paid" via a `PUT /order/:id` request after a successful Razorpay flow. The backend webhook (`paymentController.js`) records the payment but *does not* verify it against the order total or enforce state changes. 
**Why it is dangerous:** The client has complete authority over the payment state. 
**How it could be exploited:** A malicious user or compromised staff device can intercept the network request and send `PUT /order/:id` with `paymentStatus: "Paid"` without actually making a payment, entirely bypassing Razorpay.
**Recommended fix:** The backend Webhook must handle marking the order as `Paid` by verifying the webhook signature and cross-checking the payment amount against the `Order` total. The client should only poll for status or receive a WebSocket event.

### 2. Multi-Resort Insecure Direct Object Reference (IDOR)
**Severity:** CRITICAL
**File:** Across `pos-backend/controllers/` (user, room, reservation, inventory, supplier, order, role, etc.)
**Problem:** ALMOST EVERY endpoint uses `findById`, `findByIdAndUpdate`, or `findByIdAndDelete` on `req.params.id` without validating the tenant (`req.user.outlet`).
**Why it is dangerous:** There is zero tenant isolation at the database query level for specific resources. 
**How it could be exploited:** A Waiter at Resort A can send `GET /api/room/<Resort B Room ID>` or `DELETE /api/reservation/<Resort B Reservation ID>` and manipulate another business's data simply by knowing or guessing an ID.
**Recommended fix:** Replace all `Model.findById(id)` queries with `Model.findOne({ _id: id, outlet: req.user.outlet })`.

### 3. Missing Socket.IO Authentication
**Severity:** CRITICAL
**File:** `pos-backend/app.js` (Line ~132)
**Problem:** The Socket.IO connection event (`io.on("connection")`) and room joining events (`socket.on("joinOutlet")`) do not require a JWT or any authentication.
**Why it is dangerous:** Anyone on the internet can connect to the WebSocket server.
**How it could be exploited:** An attacker can run a simple script to connect to the socket, emit `joinOutlet("resort_id")`, and passively listen to all real-time business data (orders, staff changes, inventory alerts) belonging to that resort.
**Recommended fix:** Implement an `io.use()` middleware to verify the JWT token from `socket.handshake.auth.token` before allowing a connection.

### 4. Privilege Escalation (Admin can create Owner)
**Severity:** CRITICAL
**File:** `pos-backend/controllers/userController.js` (Line ~26)
**Problem:** The `register` endpoint allows an `Admin` to pass `role: "Owner"` in the request body. The server blindly resolves this role and creates the user.
**Why it is dangerous:** A compromised Admin account can elevate privileges and create uncontrollable Owner accounts.
**How it could be exploited:** An Admin sends a POST to `/register` assigning the target user the Owner role.
**Recommended fix:** Implement a hierarchy check ensuring the caller's role rank is strictly greater than the role rank they are trying to assign.

### 5. Weak JWT Secret in Source Code
**Severity:** CRITICAL
**File:** `pos-backend/.env`
**Problem:** `JWT_SECRET=supersecretjwtsecretkey12345` is a hardcoded, guessable secret.
**Why it is dangerous:** Anyone who guesses or extracts this string can forge valid JWT tokens.
**How it could be exploited:** An attacker generates a JWT locally with an arbitrary `_id` and the `Owner` role, signs it with this string, and gets complete control of the system.
**Recommended fix:** Generate a cryptographically secure 256-bit random string and enforce a minimum length in `config.js`.

---

## 🟠 HIGH FINDINGS

### 6. Active Tokens for Disabled Users
**Severity:** HIGH
**File:** `pos-backend/middlewares/tokenVerification.js` (Line ~21)
**Problem:** The JWT verification middleware checks if the user exists in the database, but does not check if `user.isEnabled === true`.
**Why it is dangerous:** If an employee is fired and their account is disabled (`isEnabled: false`), their existing token (and cookie) remains valid until it expires.
**How it could be exploited:** A terminated employee can continue to access the system using their active session.
**Recommended fix:** Update the query to `User.findOne({ _id: decodeToken._id, isEnabled: true })`.

### 7. Legacy Role Bypass in RBAC
**Severity:** HIGH
**File:** `pos-backend/middlewares/tokenVerification.js` (Line ~35)
**Problem:** If a user document has a string role (e.g., `role: "Owner"`) instead of an ObjectId, the fallback logic assigns `req.user.roleName = user.role`. 
**Why it is dangerous:** It entirely bypasses the strict Role schema and database permission resolution.
**How it could be exploited:** If an attacker can manipulate the DB or if legacy data exists, a simple string bypasses all RBAC matrix checks.
**Recommended fix:** Always enforce `role` to be a valid populated ObjectId.

### 8. Negative Inventory Vulnerability
**Severity:** HIGH
**File:** `pos-backend/controllers/orderController.js` (Line ~356)
**Problem:** The inventory deduction logic uses `$inc: { quantity: -deductQty }` without ensuring the quantity doesn't drop below zero.
**Why it is dangerous:** Inventory levels become mathematically corrupted.
**How it could be exploited:** Ordering 10 items when only 2 are left will result in a stock count of `-8`. 
**Recommended fix:** Add a guard to the query filter: `quantity: { $gte: deductQty }`.

### 9. Publicly Accessible File Uploads
**Severity:** HIGH
**File:** `pos-backend/app.js` (Line ~93)
**Problem:** `app.use("/uploads", express.static(...))` serves files without authentication.
**Why it is dangerous:** Tenant media (which may include payment QR codes, invoices, or ID proofs if uploaded) is publicly accessible to anyone who can guess the URL.
**How it could be exploited:** Directory brute-forcing or URL sharing exposes private resort documents.
**Recommended fix:** Serve sensitive uploads through an authenticated controller endpoint instead of static middleware.

### 10. Missing Rate Limiting on Password Reset
**Severity:** HIGH
**File:** `pos-backend/routes/userRoute.js`
**Problem:** The `reset-password` endpoint is not protected by `express-rate-limit`.
**Why it is dangerous:** An attacker can rapidly cycle passwords on a compromised account.
**Recommended fix:** Apply a strict rate limiter (e.g., 5 requests per 15 minutes).

### 11. Stack Traces Leaked in API Responses
**Severity:** HIGH
**File:** `pos-backend/middlewares/globalErrorHandler.js`
**Problem:** Exposes `err.stack` if `NODE_ENV=development`.
**Why it is dangerous:** Exposes internal file paths, database query structure, and application logic.
**Recommended fix:** Ensure `NODE_ENV=production` is strictly enforced on servers.

### 12. Vulnerable Mobile Dependencies
**Severity:** HIGH
**File:** `pos-mobile/package.json`
**Problem:** `npm audit` returned 20 vulnerabilities, including a high-severity infinite loop DoS vulnerability in `image-size` (CVE/GHSA-w3rx-r6r6-pgpr).
**Recommended fix:** Run `npm audit fix` and upgrade `expo` and `react-native` peer dependencies.

---

## 🟡 MEDIUM FINDINGS

### 13. Double Token Exposure (Body + Cookie)
**Severity:** MEDIUM
**File:** `pos-backend/controllers/userController.js`
**Problem:** The JWT is returned inside the JSON body as well as an `httpOnly` cookie.
**Why it is dangerous:** Exposing the token to the JS runtime defeats the entire purpose of `httpOnly` cookies.
**Recommended fix:** Rely solely on the cookie or solely on the Authorization header, not both.

### 14. Cookie Lifetime Mismatch
**Severity:** MEDIUM
**File:** `pos-backend/controllers/userController.js`
**Problem:** The JWT expires in 1 day, but the cookie `maxAge` is set to 30 days.
**Recommended fix:** Synchronize cookie `maxAge` with token expiration.

### 15. No Maximum Length on String Inputs
**Severity:** MEDIUM
**File:** `pos-backend/utils/validators.js`
**Problem:** Fields like `notes`, `specialRequest`, and `description` have no `.max()` limit.
**Why it is dangerous:** Potential Application-Layer DoS by sending multi-megabyte strings to exhaust DB storage and server memory.
**Recommended fix:** Enforce `.max(500)` or similar bounds on all text input schemas.

### 16. Missing CSRF Protection
**Severity:** MEDIUM
**File:** `pos-backend/app.js`
**Problem:** `httpOnly` cookies are used with `SameSite=lax` (in dev) without a CSRF token.
**Why it is dangerous:** Cross-site request forgery is possible against web frontends.
**Recommended fix:** Set `SameSite=none; Secure` for mobile, and implement Anti-CSRF tokens for web clients.

### 17. Hardcoded Phone Number from Mobile App
**Severity:** MEDIUM
**File:** `pos-mobile/src/screens/main/MenuScreen.tsx`
**Problem:** Mobile app hardcodes `phone: '0000000000'` on all orders.
**Why it is dangerous:** Pollutes database with invalid data, complicating incident response and customer validation.
**Recommended fix:** Remove hardcoding and prompt for actual guest info or derive it from the room reservation.

---

## 🟢 PASSED CONTROLS

The following security mechanisms were audited and found to be **satisfactory**:

* **Password Hashing:** `bcrypt` is used with a salt factor of 10. Pre-save hooks are implemented correctly.
* **Order Price Integrity:** The backend correctly iterates `req.body.items`, discards client-provided totals, and fetches the authoritative `price` directly from the database (`MenuItem.findOne`).
* **Magic Byte Validation:** File uploads are restricted to specific extensions, and the backend also properly runs the `file-type` library to read actual magic bytes to prevent masqueraded executable uploads.
* **Login Rate Limiting:** A `loginLimiter` restricts IP addresses to 5 attempts per 15 minutes, mitigating basic brute force attacks.

---

## FINAL ANSWER

**Can this backend safely be exposed to real resort customers today?**

### NO.

**Top 5 Reasons:**
1. **Multi-Resort IDOR:** A user in one resort can manipulate data (orders, rooms, inventory) in any other resort simply by altering the ID in the URL.
2. **Missing WebSocket Auth:** Real-time business data is broadcasted without any authentication check, exposing it to the public internet.
3. **Client-Side Payment Verification:** The mobile client dictates whether an order is marked as "Paid" instead of the server verifying the transaction via Razorpay webhooks.
4. **Disabled User Persistence:** Terminated employees can continue using the system until their token naturally expires because the verification middleware doesn't check their `isEnabled` status.
5. **Privilege Escalation:** Existing staff or admins can register an account with the "Owner" role, granting themselves full, unrestricted access to the system.
