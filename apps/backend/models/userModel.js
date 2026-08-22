const mongoose = require("mongoose");
const bcrypt = require("bcrypt");

const userSchema = new mongoose.Schema({
    name : {
        type: String,
        required: true,
    },

    email : {
        type: String,
        required: true,
        validate: {
            validator: function (v) {
                return /\S+@\S+\.\S+/.test(v);
            },
            message : "Email must be in valid format!"
        }
    },

    phone: {
        type : Number,
        required: true,
        validate: {
            validator: function (v) {
                return /\d{10}/.test(v);
            },
            message : "Phone number must be a 10-digit number!"
        }
    },

    password: {
        type: String,
        required: false,
        select: false,
    },

    googleId: {
        type: String,
        default: null
    },

    username: {
        type: String,
        required: true,
        unique: true
    },

    profilePicture: {
        type: String,
        default: ""
    },

    gender: {
        type: String,
        enum: ["Male", "Female", "Other"],
        default: "Other"
    },

    dateOfBirth: {
        type: Date,
        default: null
    },

    address: {
        type: String,
        default: ""
    },

    emergencyContact: {
        type: String,
        default: ""
    },

    department: {
        type: String,
        enum: ["Reception", "Kitchen", "Waiters", "House Keeping", "Cashier", "Manager", "Security", "Drivers", "Maintenance", "Garden Staff", "Others"],
        default: "Others"
    },

    role: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Role",
        required: true
    },

    monthlySalary: {
        type: Number,
        default: 0
    },

    joiningDate: {
        type: Date,
        default: Date.now
    },

    workingHours: {
        type: Number,
        default: 8
    },

    shiftTimings: {
        type: String,
        default: "09:00 AM - 05:00 PM"
    },

    isEnabled: {
        type: Boolean,
        default: true
    },

    outlet: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Outlet",
        default: null
    }
}, { timestamps : true })

userSchema.pre('save', async function (next) {
    if(!this.isModified('password') || !this.password){
        return next();
    }

    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
})

module.exports = mongoose.model("User", userSchema);