const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { env } = require("../../config/env");
const AppError = require("../errors/AppError");

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new AppError("Authorization token is required", 401, "AUTH_TOKEN_REQUIRED"));
  }

  const token = authHeader.slice("Bearer ".length).trim();

  try {
    const decoded = jwt.verify(token, env.secret);

    if (!decoded.id || !mongoose.Types.ObjectId.isValid(decoded.id)) {
      return next(new AppError("Invalid authorization token", 401, "AUTH_TOKEN_INVALID"));
    }

    req.user = { id: decoded.id.toString() };
    return next();
  } catch (error) {
    return next(new AppError("Invalid authorization token", 401, "AUTH_TOKEN_INVALID"));
  }
}

module.exports = authMiddleware;
