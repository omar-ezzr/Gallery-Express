const crypto = require("crypto");
const { env } = require("../../config/env");
const logger = require("../logging/logger");

function requestLoggerMiddleware(req, res, next) {
  const requestId = req.headers["x-request-id"] || crypto.randomUUID();
  req.id = String(requestId);
  res.setHeader("X-Request-Id", req.id);

  const startedAt = Date.now();
  res.on("finish", () => {
    if (env.isTest) {
      return;
    }

    logger.info("http_request", {
      requestId: req.id,
      method: req.method,
      path: req.originalUrl?.split("?")[0] || req.path,
      statusCode: res.statusCode,
      durationMs: Date.now() - startedAt,
      userId: req.user?.id || null,
    });
  });

  return next();
}

module.exports = requestLoggerMiddleware;
