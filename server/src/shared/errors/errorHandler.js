const { env } = require("../../config/env");

function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  const statusCode = error.statusCode || 500;
  const isParserError = error.type === "entity.parse.failed" || error.type === "entity.too.large";
  const isOperational = error.isOperational || isParserError;
  const code = error.code || (isParserError ? "INVALID_REQUEST_BODY" : "INTERNAL_ERROR");
  const message = isOperational ? error.message : "Internal server error";

  if (!isOperational) {
    console.error(error);
  }

  const response = {
    success: false,
    message,
    code,
    error: {
      code,
      message,
      details: error.details || null,
      requestId: req.id || null,
    },
  };

  if (!env.isProduction && error.stack) {
    response.stack = error.stack;
  }

  return res.status(statusCode).json(response);
}

module.exports = errorHandler;
