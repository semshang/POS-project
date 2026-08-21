const config = require("../config/config");
const logger = require("../utils/logger");

const globalErrorHandler = (err, req, res, next) => {
    const rawStatus = Number(err.statusCode);
    const statusCode = Number.isInteger(rawStatus) && rawStatus >= 400 && rawStatus <= 599 ? rawStatus : 500;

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
        const sanitizedHeaders = { ...req.headers };
        if (sanitizedHeaders.authorization) sanitizedHeaders.authorization = "[REDACTED]";
        if (sanitizedHeaders.cookie) sanitizedHeaders.cookie = "[REDACTED]";
        
        const sanitizedBody = { ...req.body };
        if (sanitizedBody.password) sanitizedBody.password = "[REDACTED]";

        logger.error("Unhandled server error:", {
            error: err.message,
            stack: err.stack,
            method: req.method,
            url: req.originalUrl,
            headers: sanitizedHeaders,
            body: sanitizedBody,
            ip: req.ip
        });
    }

    return res.status(statusCode).json(response);
};

module.exports = globalErrorHandler;