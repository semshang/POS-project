const mongoose = require("mongoose");

const roleSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    description: {
        type: String,
        default: ""
    },
    permissions: {
        type: Map,
        of: [String], // Array of strings e.g., ["View", "Create", "Edit"]
        default: {}
    },
    isSystem: {
        type: Boolean,
        default: false // Set to true for core roles like "Owner" to prevent deletion
    },
    outlet: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Outlet",
        default: null
    },
    clonedFrom: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Role",
        default: null
    }
}, { timestamps: true });

roleSchema.index({ name: 1, outlet: 1 }, { unique: true });

module.exports = mongoose.model("Role", roleSchema);
