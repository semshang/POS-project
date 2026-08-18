const config = require("../config/config");

const globalErrorHandler = (err, req, res, next) => {
    const statusCode = Number(err.statusCode) || 500;

    const response = {
        success: false,
        status: statusCode,
        message:
            statusCode >= 500
                ? "Internal server error"
                : err.message || "Request failed",
    };

    // Only expose stack traces during local development.
    if (config.nodeEnv === "development") {
        response.errorStack = err.stack;
    }

    if (statusCode >= 500) {
        console.error("Unhandled server error:", err);
    }

    return res.status(statusCode).json(response);
};

module.exports = globalErrorHandler;