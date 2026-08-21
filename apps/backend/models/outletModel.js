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
  },
  settings: {
    theme: {
      primaryColor: { type: String, default: "#10b981" }, // default emerald-500
      secondaryColor: { type: String, default: "#047857" } // default emerald-700
    },
    branding: {
      logoUrl: { type: String, default: "/PARADISE INN.png" },
      receiptFooter: { type: String, default: "Thank you for visiting!" },
      paymentQrUrl: { type: String, default: "" }
    },
    features: {
      inventoryEnabled: { type: Boolean, default: true },
      roomManagementEnabled: { type: Boolean, default: true },
      reservationEnabled: { type: Boolean, default: true }
    }
  }
}, { timestamps: true });

module.exports = mongoose.model("Outlet", outletSchema);
