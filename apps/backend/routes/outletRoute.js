const express = require("express");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkRole } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { outletSchema } = require("../utils/validators");
const {
  createOutlet,
  getOutlets,
  getOutletById,
  updateOutlet,
  deleteOutlet,
  getOutletSettings,
  updateOutletSettings
} = require("../controllers/outletController");

const router = express.Router();

// Apply auth check globally on outlet routes
router.use(isVerifiedUser);

router.route("/")
  .get(getOutlets)
  .post(checkRole(["Owner", "Admin"]), validateBody(outletSchema), createOutlet);

router.route("/settings")
  .get(getOutletSettings)
  .put(checkRole(["Owner", "Admin"]), updateOutletSettings);

router.route("/:id")
  .get(getOutletById)
  .put(checkRole(["Owner", "Admin", "Outlet Manager"]), validateBody(outletSchema.partial()), updateOutlet)
  .delete(checkRole(["Owner", "Admin"]), deleteOutlet);

module.exports = router;
