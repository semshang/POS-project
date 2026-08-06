const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const User = require("./pos-backend/models/userModel");
const config = require("./pos-backend/config/config");

const testLogin = async () => {
    try {
        await mongoose.connect(config.databaseURI);
        const email = "admin@test.com";
        const password = "password123";
        
        const user = await User.findOne({ email });
        if (!user) {
            console.log("User not found!");
            process.exit(1);
        }
        
        console.log("User found:", user.email);
        console.log("Hashed password in DB:", user.password);
        
        const isMatch = await bcrypt.compare(password, user.password);
        console.log("Password match:", isMatch);
        
        process.exit(0);
    } catch (e) {
        console.error(e);
        process.exit(1);
    }
};

testLogin();
