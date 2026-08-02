const crypto = require("crypto");
const AppError = require("../../errors/AppError");
const { verifyBearerToken } = require("../../auth/tokenVerifier");
const createLoaders = require("./loaders/createLoaders");

function createLogger(requestId) {
  return {
    info(message, metadata = {}) {
      console.log(message, { requestId, ...metadata });
    },
    error(message, metadata = {}) {
      console.error(message, { requestId, ...metadata });
    },
  };
}

function resolveCurrentUser(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    return null;
  }

  try {
    return verifyBearerToken(authHeader);
  } catch (error) {
    return {
      authError: new AppError("Invalid authorization token", 401, "UNAUTHENTICATED"),
      currentUser: null,
    };
  }
}

function createGraphQLContext({ modules }) {
  return function contextFactory(req) {
    const requestId = req.headers["x-request-id"] || crypto.randomUUID();
    const authResult = resolveCurrentUser(req);
    const currentUser = authResult?.currentUser === undefined ? authResult : authResult.currentUser;
    const logger = createLogger(requestId);

    return {
      requestId,
      currentUser,
      authError: authResult?.authError || null,
      logger,
      modules,
      loaders: createLoaders({ modules, currentUser }),
    };
  };
}

module.exports = {
  createGraphQLContext,
};
