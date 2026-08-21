require("dotenv").config();

const config = Object.freeze({
    port: Number(process.env.PORT) || 8000,
    databaseURI:
        process.env.MONGODB_URI ||
        (process.env.NODE_ENV !== "production" ? "mongodb://127.0.0.1:27017/pos-db" : undefined),

    nodeEnv: process.env.NODE_ENV || "production",

    // Authentication
    accessTokenSecret: process.env.JWT_SECRET,
});

if (!config.accessTokenSecret) {
    throw new Error("JWT_SECRET is required.");
}

if (!config.databaseURI) {
    throw new Error("MONGODB_URI is required.");
}

module.exports = config;