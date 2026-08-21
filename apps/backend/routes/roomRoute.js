const express = require("express");
const { addRoom, getRooms, updateRoom, deleteRoom } = require("../controllers/roomController");
const { isVerifiedUser } = require("../middlewares/tokenVerification");
const { checkPermission } = require("../middlewares/rbacMiddleware");
const { validateBody } = require("../middlewares/validationMiddleware");
const { addRoomSchema, updateRoomSchema } = require("../utils/validators");

const router = express.Router();

router.use(isVerifiedUser);

router.post("/", checkPermission("RoomManagement", "Create"), validateBody(addRoomSchema), addRoom);
router.get("/", getRooms);
router.put("/:id", checkPermission("RoomManagement", "Edit"), validateBody(updateRoomSchema), updateRoom);
router.delete("/:id", checkPermission("RoomManagement", "Delete"), deleteRoom);

module.exports = router;
