const jwt = require("jsonwebtoken");
const mongoose = require("mongoose");
const { env } = require("../../config/env");
const AppError = require("../errors/AppError");

function verifyToken(token) {
  try {
    return jwt.verify(token, env.jwtSecret, {
      issuer: env.jwtIssuer,
      audience: env.jwtAudience,
    });
  } catch (error) {
    if (!env.isProduction) {
      return jwt.verify(token, env.secret);
    }

    throw error;
  }
}

function verifyBearerToken(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    throw new AppError("Authorization token is required", 401, "AUTH_TOKEN_REQUIRED");
  }

  const decoded = verifyToken(authHeader.slice("Bearer ".length).trim());
  const userId = decoded.sub || decoded.id;

  if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
    throw new AppError("Invalid authorization token", 401, "AUTH_TOKEN_INVALID");
  }

  return { id: userId.toString() };
}

function tryVerifyBearerToken(authHeader) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }

  try {
    return verifyBearerToken(authHeader);
  } catch (error) {
    return null;
  }
}

module.exports = {
  verifyToken,
  verifyBearerToken,
  tryVerifyBearerToken,
};
