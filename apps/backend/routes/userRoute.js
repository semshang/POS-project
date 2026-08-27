const express = require("express");
const { login, googleLogin, getUserData, logout } = require("../controllers/userController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { validateBody } = require("../middlewares/validationMiddleware");
const { loginSchema } = require("../utils/validators");
const rateLimit = require("express-rate-limit");

const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // Limit each IP to 5 requests per `window` (here, per 15 minutes)
    message: { success: false, message: "Too many login attempts, please try again later" },
    standardHeaders: true,
    legacyHeaders: false,
});

const router = express.Router();

// Authentication Routes
router.route("/login").post(loginLimiter, validateBody(loginSchema), login);
// Google sign-in is also credential-adjacent (mints a session), so throttle it
// with the same limiter as /login to blunt token-guessing / abuse.
router.route("/google-login").post(loginLimiter, googleLogin);
router.route("/logout").post(isVerifiedUser, logout);

router.route("/").get(isVerifiedUser, getUserData);

module.exports = router;
