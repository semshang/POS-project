const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("./models/userModel");
const config = require("./config/config");

const resetAdmin = async () => {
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
