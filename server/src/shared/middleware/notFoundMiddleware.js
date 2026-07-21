const AppError = require("../errors/AppError");

function notFoundMiddleware(req, res, next) {
  return next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404, "ROUTE_NOT_FOUND"));
}

module.exports = notFoundMiddleware;
