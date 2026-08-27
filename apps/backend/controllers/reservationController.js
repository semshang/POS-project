const Reservation = require("../models/reservationModel");
const Room = require("../models/roomModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");
const logActivity = require("../utils/activityLogger");

const createReservation = async (req, res, next) => {
  try {
    let outletId = req.user.outlet;
    
    if (!outletId && (req.user.role === "Owner" || req.user.role === "Admin")) {
       const Outlet = require("../models/outletModel");
       const firstOutlet = await Outlet.findOne();
       if (firstOutlet) outletId = firstOutlet._id;
    }

    if (!outletId) return next(createHttpError(400, "Please provide an outlet ID."));

    if (req.body.clientRequestId) {
      const existingRes = await Reservation.findOne({ 
        outlet: outletId, 
        clientRequestId: req.body.clientRequestId 
      });
      if (existingRes) {
        return res.status(200).json({ 
          success: true, 
          message: "Reservation already exists (idempotent)", 
          data: existingRes 
        });
      }
    }

    const supportsTransactions = req.app.get("supportsTransactions");
    let session;
    if (supportsTransactions) {
      session = await mongoose.startSession();
      session.startTransaction();
    }

    let reservation;
    try {
      if (req.body.room) {
        let overlapQuery = Reservation.findOne({
          room: req.body.room,
          outlet: outletId,
          status: { $nin: ['Cancelled', 'Checked-out'] },
          $or: [
            { checkInDate: { $lt: req.body.checkOutDate }, checkOutDate: { $gt: req.body.checkInDate } }
          ]
        });
        if (session) overlapQuery = overlapQuery.session(session);
        const overlapping = await overlapQuery;
        
        if (overlapping) {
          throw createHttpError(409, "This room is already reserved for the selected dates.");
        }
      }

      reservation = new Reservation({ ...req.body, outlet: outletId });
      const saveOptions = session ? { session } : {};
      await reservation.save(saveOptions);

      if (reservation.room && (reservation.status === "Confirmed" || reservation.status === "Checked-in")) {
        const roomUpdateOps = { 
            status: reservation.status === "Checked-in" ? "Occupied" : "Reserved", 
            currentReservation: reservation._id 
        };
        const roomUpdateOptions = session ? { new: true, session } : { new: true };
        await Room.findByIdAndUpdate(reservation.room, roomUpdateOps, roomUpdateOptions);
      }

      if (session) await session.commitTransaction();
    } catch (err) {
      if (session) await session.abortTransaction();
      throw err;
    } finally {
      if (session) session.endSession();
    }

    if (reservation.room && (reservation.status === "Confirmed" || reservation.status === "Checked-in")) {
        const updatedRoom = await Room.findById(reservation.room);
        const io = req.app.get("io");
        if (io && updatedRoom) io.to(outletId.toString()).emit("roomUpdated", updatedRoom);
    }

    const io = req.app.get("io");
    if (io) io.to(outletId.toString()).emit("reservationUpdated", reservation);

    await logActivity(req, 'RESERVATION_CREATED', `Created reservation #${reservation._id.toString().slice(-5)}`, 'Reservations');

    res.status(201).json({ success: true, message: "Reservation created!", data: reservation });
  } catch (error) {
    next(error);
  }
};

const getReservations = async (req, res, next) => {
  try {
    const { page = 1, limit = 50 } = req.query;
    const pageNum = parseInt(page);
    const limitNum = parseInt(limit);

    const filter = {};
    if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
    }
    filter.outlet = req.user.outlet;

    const reservations = await Reservation.find(filter)
      .populate("room")
      .sort({ createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum);
      
    const total = await Reservation.countDocuments(filter);
    const pages = Math.ceil(total / limitNum);

    res.status(200).json({ 
      success: true, 
      data: reservations,
      pagination: { total, page: pageNum, pages }
    });
  } catch (error) {
    next(error);
  }
};

const updateReservation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const reservation = await Reservation.findById(id);
    if (!reservation) return next(createHttpError(404, "Not found"));
    if (reservation.outlet?.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to modify this resource."));
    }

    // Tenant integrity: never allow the outlet/_id of a reservation to be
    // reassigned through the generic update body.
    delete req.body.outlet;
    delete req.body._id;

    const roomChanged = req.body.room && req.body.room !== reservation.room?.toString();
    const datesChanged = req.body.checkInDate || req.body.checkOutDate;
    
    const supportsTransactions = req.app.get("supportsTransactions");
    let session;
    if (supportsTransactions) {
      session = await mongoose.startSession();
      session.startTransaction();
    }

    let updatedReservation;
    try {
      if (roomChanged || datesChanged) {
        const checkRoom = req.body.room || reservation.room;
        const checkIn = req.body.checkInDate || reservation.checkInDate;
        const checkOut = req.body.checkOutDate || reservation.checkOutDate;
        
        if (checkRoom) {
          let overlapQuery = Reservation.findOne({
            _id: { $ne: id },
            room: checkRoom,
            outlet: reservation.outlet,
            status: { $nin: ['Cancelled', 'Checked-out'] },
            $or: [
              { checkInDate: { $lt: checkOut }, checkOutDate: { $gt: checkIn } }
            ]
          });
          if (session) overlapQuery = overlapQuery.session(session);
          const overlapping = await overlapQuery;
          
          if (overlapping) {
            throw createHttpError(409, "This room is already reserved for the selected dates.");
          }
        }
      }

      const updateOptions = session ? { new: true, session } : { new: true };
      updatedReservation = await Reservation.findByIdAndUpdate(id, req.body, updateOptions);

      // Handle check-in check-out status logic
      if (req.body.status === "Checked-in" && updatedReservation.room) {
          const updatedRoom = await Room.findByIdAndUpdate(updatedReservation.room, { status: "Occupied", currentReservation: updatedReservation._id }, updateOptions);
          const io = req.app.get("io");
          if (io && updatedRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", updatedRoom);
      } else if (req.body.status === "Checked-out" && updatedReservation.room) {
          const targetRoomStatus = req.body.roomStatusAfterCheckout || "Cleaning Required";
          const updatedRoom = await Room.findByIdAndUpdate(updatedReservation.room, { status: targetRoomStatus, currentReservation: null }, updateOptions);
          
          // On checkout, settle all associated Room Bill orders through the
          // server-authoritative payment service so each one gets a persisted
          // Payment record (amount always computed from the order's bills).
          const Order = require("../models/orderModel");
          const { settleOrderPayment } = require("../services/orderPaymentService");
          let orderQuery = Order.find({
              room: updatedReservation.room,
              paymentMethod: "Room Bill",
              paymentStatus: { $ne: "Paid" }
          });
          if (session) orderQuery = orderQuery.session(session);
          const roomOrders = await orderQuery;

          const checkoutMethod =
              req.body.payments && req.body.payments[0] && req.body.payments[0].method
                  ? req.body.payments[0].method
                  : "Room Bill";

          for (const o of roomOrders) {
              try {
                  await settleOrderPayment({
                      order: o,
                      method: checkoutMethod,
                      userId: req.user._id,
                      outletId: reservation.outlet,
                      session,
                  });
              } catch (err) {
                  if (err.statusCode === 409) continue; // settled concurrently
                  throw err;
              }
          }

          const io = req.app.get("io");
          if (io && updatedRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", updatedRoom);
      } else if (req.body.status === "Cancelled" && updatedReservation.room) {
          // Cancelling a reservation must release its room — but only if this
          // reservation is still the room's current holder, so we never stomp a
          // newer booking that has since taken the room.
          const freedRoom = await Room.findOneAndUpdate(
              { _id: updatedReservation.room, currentReservation: updatedReservation._id },
              { status: "Available", currentReservation: null },
              updateOptions
          );
          const io = req.app.get("io");
          if (io && freedRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", freedRoom);
      }

      // If the reservation was moved to a different room, release the room it
      // used to occupy — guarded so we only free it when THIS reservation is
      // still the old room's current holder, so we never stomp a newer booking
      // that has since taken that room.
      if (roomChanged && reservation.room) {
          const freedOldRoom = await Room.findOneAndUpdate(
              { _id: reservation.room, currentReservation: updatedReservation._id },
              { status: "Available", currentReservation: null },
              updateOptions
          );
          const io = req.app.get("io");
          if (io && freedOldRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", freedOldRoom);
      }

      // Reflect the reservation's status on the newly-assigned room when a move
      // happens WITHOUT an explicit status transition — the Checked-in /
      // Checked-out / Cancelled branches above already manage the new room when
      // status itself changes, so we skip those to avoid double-handling.
      const HANDLED_ROOM_TRANSITIONS = ["Checked-in", "Checked-out", "Cancelled"];
      if (roomChanged && updatedReservation.room && !HANDLED_ROOM_TRANSITIONS.includes(req.body.status)) {
          let newRoomStatus = null;
          if (updatedReservation.status === "Checked-in") newRoomStatus = "Occupied";
          else if (updatedReservation.status === "Confirmed") newRoomStatus = "Reserved";
          if (newRoomStatus) {
              const claimedRoom = await Room.findByIdAndUpdate(
                  updatedReservation.room,
                  { status: newRoomStatus, currentReservation: updatedReservation._id },
                  updateOptions
              );
              const io = req.app.get("io");
              if (io && claimedRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", claimedRoom);
          }
      }

      if (session) await session.commitTransaction();
    } catch (err) {
      if (session) await session.abortTransaction();
      throw err;
    } finally {
      if (session) session.endSession();
    }

    const io = req.app.get("io");
    if (io) io.to(reservation.outlet.toString()).emit("reservationUpdated", updatedReservation);

    await logActivity(req, 'RESERVATION_UPDATED', `Updated reservation #${updatedReservation._id.toString().slice(-5)}`, 'Reservations');

    res.status(200).json({ success: true, message: "Reservation updated!", data: updatedReservation });
  } catch (error) {
    next(error);
  }
};

const deleteReservation = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const reservation = await Reservation.findById(id);
    if (!reservation) return next(createHttpError(404, "Not found"));
    if (reservation.outlet?.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to modify this resource."));
    }
    
    // Free up room if it was tied to this
    if (reservation.room) {
      const updatedRoom = await Room.findByIdAndUpdate(reservation.room, { status: "Available", currentReservation: null }, { new: true });
      const io = req.app.get("io");
      if (io && updatedRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", updatedRoom);
    }

    await Reservation.findByIdAndDelete(id);
    
    const io = req.app.get("io");
    if (io) io.to(reservation.outlet.toString()).emit("reservationUpdated", { _id: id, deleted: true });

    await logActivity(req, 'RESERVATION_CANCELLED', `Deleted reservation #${id.slice(-5)}`, 'Reservations');

    res.status(200).json({ success: true, message: "Reservation deleted!" });
  } catch (error) {
    next(error);
  }
};

const checkIn = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const reservation = await Reservation.findById(id);
    if (!reservation) return next(createHttpError(404, "Reservation not found"));
    if (reservation.outlet?.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to modify this resource."));
    }

    if (!reservation.room) {
      return next(createHttpError(400, "Cannot check-in without an assigned room."));
    }

    const supportsTransactions = req.app.get("supportsTransactions");
    let session;
    if (supportsTransactions) {
      session = await mongoose.startSession();
      session.startTransaction();
    }

    let updatedReservation;
    try {
      const updateOptions = session ? { new: true, session } : { new: true };
      
      updatedReservation = await Reservation.findByIdAndUpdate(
        id, 
        { status: "Checked-in" }, 
        updateOptions
      );

      const updatedRoom = await Room.findByIdAndUpdate(
        reservation.room, 
        { status: "Occupied", currentReservation: updatedReservation._id }, 
        updateOptions
      );

      if (session) await session.commitTransaction();

      const io = req.app.get("io");
      if (io) {
        if (updatedRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", updatedRoom);
        io.to(reservation.outlet.toString()).emit("reservationUpdated", updatedReservation);
      }
    } catch (err) {
      if (session) await session.abortTransaction();
      throw err;
    } finally {
      if (session) session.endSession();
    }

    await logActivity(req, 'RESERVATION_UPDATED', `Checked in reservation #${updatedReservation._id.toString().slice(-5)}`, 'Reservations');

    res.status(200).json({ success: true, message: "Checked in successfully!", data: updatedReservation });
  } catch (error) {
    next(error);
  }
};

const checkOut = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) return next(createHttpError(400, "Invalid id!"));

    const reservation = await Reservation.findById(id);
    if (!reservation) return next(createHttpError(404, "Reservation not found"));
    if (reservation.outlet?.toString() !== req.user.outlet?.toString()) {
      return next(createHttpError(403, "Not authorized to modify this resource."));
    }

    const supportsTransactions = req.app.get("supportsTransactions");
    let session;
    if (supportsTransactions) {
      session = await mongoose.startSession();
      session.startTransaction();
    }

    let updatedReservation;
    try {
      const updateOptions = session ? { new: true, session } : { new: true };
      
      updatedReservation = await Reservation.findByIdAndUpdate(
        id, 
        { status: "Completed" },
        updateOptions
      );

      if (reservation.room) {
        const updatedRoom = await Room.findByIdAndUpdate(
          reservation.room, 
          { status: "Cleaning", currentReservation: null }, 
          updateOptions
        );

        const Order = require("../models/orderModel");
        const { settleOrderPayment } = require("../services/orderPaymentService");
        let orderQuery = Order.find({
            room: reservation.room,
            paymentMethod: "Room Bill",
            paymentStatus: { $ne: "Paid" }
        });
        if (session) orderQuery = orderQuery.session(session);
        const roomOrders = await orderQuery;

        const checkoutMethod =
            req.body.payments && req.body.payments[0] && req.body.payments[0].method
                ? req.body.payments[0].method
                : "Room Bill";

        for (const o of roomOrders) {
            try {
                await settleOrderPayment({
                    order: o,
                    method: checkoutMethod,
                    userId: req.user._id,
                    outletId: reservation.outlet,
                    session,
                });
            } catch (err) {
                if (err.statusCode === 409) continue; // settled concurrently
                throw err;
            }
        }

        const io = req.app.get("io");
        if (io && updatedRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", updatedRoom);
      }

      if (session) await session.commitTransaction();

      const io = req.app.get("io");
      if (io) io.to(reservation.outlet.toString()).emit("reservationUpdated", updatedReservation);
    } catch (err) {
      if (session) await session.abortTransaction();
      throw err;
    } finally {
      if (session) session.endSession();
    }

    await logActivity(req, 'RESERVATION_UPDATED', `Checked out reservation #${updatedReservation._id.toString().slice(-5)}`, 'Reservations');

    res.status(200).json({ success: true, message: "Checked out successfully!", data: updatedReservation });
  } catch (error) {
    next(error);
  }
};

module.exports = { createReservation, getReservations, updateReservation, deleteReservation, checkIn, checkOut };
