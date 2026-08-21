const mongoose = require("mongoose");

const outletSchema = new mongoose.Schema({
  name: { type: String, required: true, unique: true },
  type: {
    type: String,
    enum: ["restaurant", "bar", "cafe", "banquet", "room-service"],
    required: true
  },
  location: { type: String, default: "" },
  operatingHours: {
    open: { type: String, default: "07:00" },
    close: { type: String, default: "23:00" }
  },
  taxProfile: {
    vat: { type: Number, default: 5 }, // 5% default VAT
    serviceCharge: { type: Number, default: 5 } // 5% default Service Charge
  },
  printerConfig: {
    ip: { type: String, default: "192.168.1.100" },
    port: { type: Number, default: 9100 }
  }
}, { timestamps: true });

module.exports = mongoose.model("Outlet", outletSchema);
