const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("../models/userModel");
const config = require("../config/config");

const resetAdmin = async () => {
    if (config.nodeEnv !== "development" && process.env.ALLOW_ADMIN_RESET_IN_PROD !== "true") {
        console.error("❌ SAFETY ERROR: Refusing to run in non-development environment to protect production data.");
        console.error("Set NODE_ENV=development or ALLOW_ADMIN_RESET_IN_PROD=true to override.");
        process.exit(1);
    }

    try {
        await mongoose.connect(config.databaseURI);
        const email = "admin@test.com";
        const password = "password123";
        
        let user = await User.findOne({ email });
        if (user) {
            console.log("Admin found. Resetting password...");
            user.password = password; // Will be hashed correctly by pre('save') now!
            await user.save();
            console.log("Password reset successfully!");
        } else {
            console.log("Admin not found.");
        }
        
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};

resetAdmin();
