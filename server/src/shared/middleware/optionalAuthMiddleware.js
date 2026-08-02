const { tryVerifyBearerToken } = require("../auth/tokenVerifier");

function optionalAuthMiddleware(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return next();
  }

  req.user = tryVerifyBearerToken(authHeader) || undefined;

  return next();
}

module.exports = optionalAuthMiddleware;
