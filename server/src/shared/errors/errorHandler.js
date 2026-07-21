const { env } = require("../../config/env");

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;
  const code = error.code || "INTERNAL_ERROR";
  const message = error.isOperational ? error.message : "Internal server error";

  if (!error.isOperational) {
    console.error(error);
  }

  const response = {
    success: false,
    message,
    code,
  };

  if (!env.isProduction && error.stack) {
    response.stack = error.stack;
  }

  return res.status(statusCode).json(response);
}

module.exports = errorHandler;
