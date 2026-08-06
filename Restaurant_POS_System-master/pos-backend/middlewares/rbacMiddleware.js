const createHttpError = require("http-errors");

const checkRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(createHttpError(401, "Authentication required: please log in first."));
    }

    if (!allowedRoles.includes(req.user.roleName)) {
      return next(createHttpError(403, `Access denied: insufficient permissions. Role '${req.user.roleName}' is not authorized.`));
    }

    next();
  };
};

const checkPermission = (moduleName, action) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(createHttpError(401, "Authentication required."));
    }

    // Owner has implicit full access
    if (req.user.roleName === 'Owner' || req.user.roleName === 'Admin') {
      return next();
    }

    const perms = req.user.permissions;
    if (!perms || !perms.has(moduleName)) {
      return next(createHttpError(403, `Access denied: missing permissions for module ${moduleName}.`));
    }

    const actions = perms.get(moduleName);
    if (!actions.includes(action)) {
      return next(createHttpError(403, `Access denied: missing '${action}' permission for module ${moduleName}.`));
    }

    next();
  };
};

module.exports = {
  checkRole,
  checkPermission
};
