const mongoose = require("mongoose");
const User = require("./models/userModel");
const config = require("./config/config");

const resetAdmin = async () => {
  try {
    await mongoose.connect(config.databaseURI);
    const adminUser = await User.findOne({ email: "admin@test.com" });
    if (adminUser) {
      adminUser.password = "password123";
      await adminUser.save(); // This triggers the pre('save') hook to hash it
      console.log("Admin password reset successfully to: password123");
    } else {
      console.log("Admin user not found.");
    }
    process.exit(0);
  } catch (error) {
    console.error(error);
    process.exit(1);
  }
};

resetAdmin();
