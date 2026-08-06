const express = require("express");
const { createReservation, getReservations, updateReservation, deleteReservation } = require("../controllers/reservationController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", createReservation);
router.get("/", getReservations);
router.put("/:id", updateReservation);
router.delete("/:id", deleteReservation);

module.exports = router;
