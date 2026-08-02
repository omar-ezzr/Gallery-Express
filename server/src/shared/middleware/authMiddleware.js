const AppError = require("../errors/AppError");
const { verifyBearerToken } = require("../auth/tokenVerifier");

function authMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next(new AppError("Authorization token is required", 401, "AUTH_TOKEN_REQUIRED"));
  }

  try {
    req.user = verifyBearerToken(authHeader);
    return next();
  } catch (error) {
    return next(new AppError("Invalid authorization token", 401, "AUTH_TOKEN_INVALID"));
  }
}

module.exports = authMiddleware;
