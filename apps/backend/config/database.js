const mongoose = require("mongoose");
const config = require("./config");

const connectDB = async () => {
    try {
        mongoose.connection.on("error", (error) => {
            console.error(`❌ MongoDB error: ${error.message}`);
        });

        mongoose.connection.on("disconnected", () => {
            console.warn("⚠️ MongoDB disconnected.");
        });

        const conn = await mongoose.connect(config.databaseURI, {
            serverSelectionTimeoutMS: 10000,
        });

        console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

        return conn;
    } catch (error) {
        console.error(
            `❌ Database connection failed: ${error instanceof Error ? error.message : "Unknown error"
            }`
        );

        // Do not start the application normally without a database.
        process.exit(1);
    }
};

const disconnectDB = async () => {
    try {
        if (mongoose.connection.readyState !== 0) {
            await mongoose.disconnect();
            console.log("✅ MongoDB disconnected.");
        }
    } catch (error) {
        console.error(
            `❌ MongoDB disconnect failed: ${error instanceof Error ? error.message : "Unknown error"
            }`
        );
    }
};

module.exports = connectDB;
module.exports.disconnectDB = disconnectDB;

const handleExit = async () => {
    await disconnectDB();
    process.exit(0);
};

process.once("SIGINT", handleExit);
process.once("SIGTERM", handleExit);