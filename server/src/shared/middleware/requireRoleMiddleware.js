const AppError = require("../errors/AppError");
const identityModule = require("../../modules/identity");

function requireRole(...allowedRoles) {
  const allowed = new Set(allowedRoles.flat());

  return async function roleGuard(req, _res, next) {
    try {
      if (!req.user?.id) {
        return next(new AppError("Authorization token is required", 401, "AUTH_TOKEN_REQUIRED"));
      }

      const user = await identityModule.getUserById(req.user.id);
      if (!user) {
        return next(new AppError("User not found", 401, "AUTH_TOKEN_INVALID"));
      }

      if (["suspended", "disabled"].includes(user.accountStatus)) {
        return next(new AppError("Account is not active", 403, "ACCOUNT_NOT_ACTIVE"));
      }

      if (!allowed.has(user.role || "user")) {
        return next(new AppError("Insufficient permissions", 403, "FORBIDDEN"));
      }

      req.user.role = user.role;
      return next();
    } catch (error) {
      return next(error);
    }
  };
}

module.exports = requireRole;
