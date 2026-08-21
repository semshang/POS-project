const createHttpError = require("http-errors");

const validateBody = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const errorMessages = result.error.issues.map(err => `${err.path.join('.')}: ${err.message}`).join(", ");
      return next(createHttpError(400, `Validation failed: ${errorMessages}`));
    }
    // Replace req.body with the parsed/validated data (this handles coercion/defaults if defined)
    req.body = result.data;
    next();
  };
};

const validateParams = (schema) => {
  return (req, res, next) => {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      const errorMessages = result.error.issues.map(err => `${err.path.join('.')}: ${err.message}`).join(", ");
      return next(createHttpError(400, `Validation failed for URL parameters: ${errorMessages}`));
    }
    next();
  };
};

module.exports = {
  validateBody,
  validateParams
};
