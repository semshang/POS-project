const winston = require('winston');

const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    // Rotate each log at 5MB, keeping 5 rotated files (built-in — no extra dependency).
    new winston.transports.File({ filename: 'logs/error.log', level: 'error', maxsize: 5 * 1024 * 1024, maxFiles: 5, tailable: true }),
    new winston.transports.File({ filename: 'logs/combined.log', maxsize: 5 * 1024 * 1024, maxFiles: 5, tailable: true }),
  ],
});

if (process.env.NODE_ENV !== 'production') {
  logger.add(new winston.transports.Console({
    format: winston.format.simple(),
  }));
}

module.exports = logger;
