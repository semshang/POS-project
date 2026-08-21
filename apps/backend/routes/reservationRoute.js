const express = require("express");
const { createReservation, getReservations, updateReservation, deleteReservation, checkIn, checkOut } = require("../controllers/reservationController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { addReservationSchema, updateReservationSchema } = require("../utils/validators");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", checkPermission("RoomManagement", "Create"), validateBody(addReservationSchema), createReservation);
router.get("/", getReservations);
router.put("/:id/check-in", checkPermission("RoomManagement", "Edit"), checkIn);
router.put("/:id/check-out", checkPermission("RoomManagement", "Edit"), checkOut);
router.put("/:id", checkPermission("RoomManagement", "Edit"), validateBody(updateReservationSchema), updateReservation);
router.delete("/:id", checkPermission("RoomManagement", "Delete"), deleteReservation);

module.exports = router;
