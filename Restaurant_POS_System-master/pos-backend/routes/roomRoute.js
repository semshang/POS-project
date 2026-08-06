const express = require("express");
const { addRoom, getRooms, updateRoom, deleteRoom } = require("../controllers/roomController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", addRoom);
router.get("/", getRooms);
router.put("/:id", updateRoom);
router.delete("/:id", deleteRoom);

module.exports = router;
