const express = require("express");
const { register, login, getUserData, logout, getAllStaff, updateStaff, deleteStaff, resetPassword, toggleStatus } = require("../controllers/userController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkRole } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { registerSchema, loginSchema } = require("../utils/validators");

const router = express.Router();

// Authentication Routes
router.route("/register").post(isVerifiedUser, checkRole(["Owner", "Admin"]), validateBody(registerSchema), register);
router.route("/login").post(validateBody(loginSchema), login);
router.route("/logout").post(isVerifiedUser, logout);

router.route("/").get(isVerifiedUser, getUserData);

// HR / Staff Management Routes
router.route("/staff").get(isVerifiedUser, checkRole(["Owner", "Manager", "Admin"]), getAllStaff);
router.route("/staff/:id").put(isVerifiedUser, checkRole(["Owner", "Manager", "Admin"]), updateStaff);
router.route("/staff/:id").delete(isVerifiedUser, checkRole(["Owner", "Admin"]), deleteStaff);
router.route("/staff/:id/reset-password").put(isVerifiedUser, checkRole(["Owner", "Admin"]), resetPassword);
router.route("/staff/:id/toggle-status").put(isVerifiedUser, checkRole(["Owner", "Admin"]), toggleStatus);

module.exports = router;