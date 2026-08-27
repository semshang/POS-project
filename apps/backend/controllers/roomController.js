const Room = require("../models/roomModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");
const logActivity = require("../utils/activityLogger");

const addRoom = async (req, res, next) => {
  try {
    let outletId = req.user.outlet;
    
    if (!outletId && (req.user.role === "Owner" || req.user.role === "Admin")) {
       const Outlet = require("../models/outletModel");
       const firstOutlet = await Outlet.findOne();
       if (firstOutlet) outletId = firstOutlet._id;
    }

    if (!outletId) return next(createHttpError(400, "Please provide an outlet ID."));

    const isRoomPresent = await Room.findOne({ roomNo: req.body.roomNo, outlet: outletId });
    if (isRoomPresent) return next(createHttpError(400, `Room already exists in this outlet!`));

    const newRoom = new Room({ ...req.body, outlet: outletId });
    await newRoom.save();

    const io = req.app.get("io");
    if (io) io.to(outletId.toString()).emit("roomUpdated", newRoom);

    res.status(201).json({ success: true, message: "Room added!", data: newRoom });
  } catch (error) {
    // The findOne pre-check above is NOT atomic with this save. Two concurrent
    // requests for the same roomNo can both pass the check and then collide on
    // the unique { outlet, roomNo } index — the second save throws E11000.
    // The DB already prevented the duplicate; translate the error into the same
    // clean 400 the pre-check returns instead of leaking a 500.
    if (error && error.code === 11000) {
      return next(createHttpError(400, "Room already exists in this outlet!"));
    }
    next(error);
  }
};

const getRooms = async (req, res, next) => {
  try {
    const filter = {};
    if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
      }
      filter.outlet = req.user.outlet;

    const rooms = await Room.find(filter).populate({
      path: "currentReservation",
      select: "guestDetails checkInDate checkOutDate"
    }).sort({ roomNo: 1 });
    
    res.status(200).json({ success: true, data: rooms });
  } catch (error) {
    next(error);
  }
};

const updateRoom = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const room = await Room.findById(id);
    if (!room) return next(createHttpError(404, "Not found"));
    if (room.outlet?.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to modify this resource."));
    }

    if (req.body.status === 'Available' && room.currentReservation) {
      return next(createHttpError(409, "Cannot mark room as Available while a reservation is still active. Check out the guest first."));
    }

    // Tenant integrity: never allow the outlet/_id of a record to be reassigned
    // through a generic update body.
    delete req.body.outlet;
    delete req.body._id;

    const updatedRoom = await Room.findByIdAndUpdate(id, req.body, { new: true });
    
    let actionType = 'ROOM_UPDATED';
    let actionDesc = `Updated Room ${room.roomNo}`;
    if (req.body.pricePerNight !== undefined && req.body.pricePerNight !== room.pricePerNight) {
        actionType = 'ROOM_PRICING_CHANGED';
        actionDesc = `Changed price of Room ${room.roomNo} from $${room.pricePerNight} to $${req.body.pricePerNight}`;
    }
    await logActivity(req, actionType, actionDesc, 'Rooms');

    const io = req.app.get("io");
    if (io) io.to(room.outlet.toString()).emit("roomUpdated", updatedRoom);

    res.status(200).json({ success: true, message: "Room updated!", data: updatedRoom });
  } catch (error) {
    next(error);
  }
};

const deleteRoom = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const room = await Room.findById(id);
    if (!room) return next(createHttpError(404, "Not found"));
    if (room.outlet?.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to modify this resource."));
    }

    await Room.findByIdAndDelete(id);

    const io = req.app.get("io");
    if (io) io.to(room.outlet.toString()).emit("roomUpdated", { _id: id, deleted: true });

    res.status(200).json({ success: true, message: "Room deleted!" });
  } catch (error) {
    next(error);
  }
};

module.exports = { addRoom, getRooms, updateRoom, deleteRoom };
