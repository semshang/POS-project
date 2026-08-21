const express = require("express");
const { register, login, googleLogin, getUserData, logout, getAllStaff, updateStaff, deleteStaff, resetPassword, toggleStatus } = require("../controllers/userController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkRole } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { registerSchema, loginSchema, updateStaffSchema, resetPasswordSchema } = require("../utils/validators");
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
router.route("/register").post(isVerifiedUser, checkRole(["Owner", "Admin"]), validateBody(registerSchema), register);
router.route("/login").post(loginLimiter, validateBody(loginSchema), login);
router.route("/google-login").post(googleLogin);
router.route("/logout").post(isVerifiedUser, logout);

router.route("/").get(isVerifiedUser, getUserData);

// HR / Staff Management Routes
router.route("/staff").get(isVerifiedUser, checkRole(["Owner", "Manager", "Admin"]), getAllStaff);
router.route("/staff/:id").put(isVerifiedUser, checkRole(["Owner", "Manager", "Admin"]), validateBody(updateStaffSchema), updateStaff);
router.route("/staff/:id").delete(isVerifiedUser, checkRole(["Owner", "Admin"]), deleteStaff);
router.route("/staff/:id/reset-password").put(isVerifiedUser, checkRole(["Owner", "Admin"]), validateBody(resetPasswordSchema), resetPassword);
router.route("/staff/:id/toggle-status").put(isVerifiedUser, checkRole(["Owner", "Admin"]), toggleStatus);

module.exports = router;