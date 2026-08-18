const Reservation = require("../models/reservationModel");
const Room = require("../models/roomModel");
const createHttpError = require("http-errors");
const mongoose = require("mongoose");

const createReservation = async (req, res, next) => {
  try {
    let outletId = req.user.outlet;
    
    if (!outletId && (req.user.role === "Owner" || req.user.role === "Admin")) {
       const Outlet = require("../models/outletModel");
       const firstOutlet = await Outlet.findOne();
       if (firstOutlet) outletId = firstOutlet._id;
    }

    if (!outletId) return next(createHttpError(400, "Please provide an outlet ID."));

    const reservation = new Reservation({ ...req.body, outlet: outletId });
    await reservation.save();

    // If room is assigned and status is confirmed or checked-in, update room
    if (reservation.room && (reservation.status === "Confirmed" || reservation.status === "Checked-in")) {
      const updatedRoom = await Room.findByIdAndUpdate(
        reservation.room, 
        { 
          status: reservation.status === "Checked-in" ? "Occupied" : "Reserved", 
          currentReservation: reservation._id 
        }, 
        { new: true }
      );
      const io = req.app.get("io");
      if (io && updatedRoom) io.to(outletId.toString()).emit("roomUpdated", updatedRoom);
    }

    const io = req.app.get("io");
    if (io) io.to(outletId.toString()).emit("reservationUpdated", reservation);

    res.status(201).json({ success: true, message: "Reservation created!", data: reservation });
  } catch (error) {
    next(error);
  }
};

const getReservations = async (req, res, next) => {
  try {
    const filter = {};
    if (!req.user.outlet) {
        return next(createHttpError(400, "User is not assigned to any outlet."));
      }
      filter.outlet = req.user.outlet;

    const reservations = await Reservation.find(filter).populate("room").sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: reservations });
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

    const updatedReservation = await Reservation.findByIdAndUpdate(id, req.body, { new: true });

    // Handle check-in check-out status logic
    if (req.body.status === "Checked-in" && updatedReservation.room) {
        const updatedRoom = await Room.findByIdAndUpdate(updatedReservation.room, { status: "Occupied", currentReservation: updatedReservation._id }, { new: true });
        const io = req.app.get("io");
        if (io && updatedRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", updatedRoom);
    } else if (req.body.status === "Checked-out" && updatedReservation.room) {
        const updatedRoom = await Room.findByIdAndUpdate(updatedReservation.room, { status: "Check Out Completed", currentReservation: null }, { new: true });
        
        // Fix: When checking out, mark all associated Room Bill orders as Paid with the checkout payment method
        const Order = require("../models/orderModel");
        const roomOrders = await Order.find({ 
            room: updatedReservation.room, 
            paymentMethod: "Room Bill", 
            paymentStatus: { $ne: "Paid" } 
        });
        
        for (const o of roomOrders) {
            o.paymentStatus = "Paid";
            if (req.body.payments && req.body.payments.length > 0) {
                // Distribute the payment method to the individual orders for the PDF report
                o.payments = [{ method: req.body.payments[0].method, amount: o.bills?.totalWithTax || 0 }];
            }
            await o.save();
        }

        const io = req.app.get("io");
        if (io && updatedRoom) io.to(reservation.outlet.toString()).emit("roomUpdated", updatedRoom);
    }

    const io = req.app.get("io");
    if (io) io.to(reservation.outlet.toString()).emit("reservationUpdated", updatedReservation);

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

    res.status(200).json({ success: true, message: "Reservation deleted!" });
  } catch (error) {
    next(error);
  }
};

module.exports = { createReservation, getReservations, updateReservation, deleteReservation };
