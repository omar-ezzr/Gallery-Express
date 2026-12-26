const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", "..", "data.env") });

function validateEnv(rawEnv = process.env) {
  const nodeEnv = rawEnv.NODE_ENV || "development";
  const port = Number.parseInt(rawEnv.PORT || "3001", 10);
  const clientOrigin = rawEnv.CLIENT_ORIGIN || "http://localhost:3000";
  const bcryptCost = Number.parseInt(rawEnv.BCRYPT_COST || (nodeEnv === "test" ? "4" : "12"), 10);
  const jwtSecret = rawEnv.JWT_SECRET || rawEnv.SECRET;
  const jwtExpiresIn = rawEnv.JWT_EXPIRES_IN || "15m";
  const jwtIssuer = rawEnv.JWT_ISSUER || "sanpgallery-api";
  const jwtAudience = rawEnv.JWT_AUDIENCE || "sanpgallery-client";
  const enableManualPurchases = rawEnv.ENABLE_MANUAL_PURCHASES === "true";
  const graphqlPath = rawEnv.GRAPHQL_PATH || "/graphql";
  const graphqlIntrospection = rawEnv.GRAPHQL_INTROSPECTION
    ? rawEnv.GRAPHQL_INTROSPECTION === "true"
    : nodeEnv !== "production";
  const graphqlIde = rawEnv.GRAPHQL_IDE
    ? rawEnv.GRAPHQL_IDE === "true"
    : nodeEnv !== "production";
  const graphqlMaxDepth = Number.parseInt(rawEnv.GRAPHQL_MAX_DEPTH || "8", 10);
  const graphqlMaxComplexity = Number.parseInt(rawEnv.GRAPHQL_MAX_COMPLEXITY || "200", 10);
  const graphqlDefaultPageSize = Number.parseInt(rawEnv.GRAPHQL_DEFAULT_PAGE_SIZE || "20", 10);
  const graphqlMaxPageSize = Number.parseInt(rawEnv.GRAPHQL_MAX_PAGE_SIZE || "50", 10);
  const redisUrl = (rawEnv.REDIS_URL || "").trim();
  const cacheEnabled = rawEnv.CACHE_ENABLED !== undefined
    ? rawEnv.CACHE_ENABLED === "true"
    : true;
  const rateLimitEnabled = rawEnv.RATE_LIMIT_ENABLED !== undefined
    ? rawEnv.RATE_LIMIT_ENABLED === "true"
    : nodeEnv !== "test";
  const paymentProvider = (rawEnv.PAYMENT_PROVIDER || "mock").trim().toLowerCase();
  const paymentWebhookSecret = rawEnv.PAYMENT_WEBHOOK_SECRET || jwtSecret;
  const stripeSecretKey = (rawEnv.STRIPE_SECRET_KEY || "").trim();
  const stripeWebhookSecret = (rawEnv.STRIPE_WEBHOOK_SECRET || paymentWebhookSecret).trim();
  const platformCommissionBps = Number.parseInt(rawEnv.PLATFORM_COMMISSION_BPS || "1500", 10);

  if (!rawEnv.MONGO_URL) {
    throw new Error("MONGO_URL is required");
  }

  if (!jwtSecret || jwtSecret.trim().length < 8) {
    throw new Error("JWT_SECRET is required and must be at least 8 characters");
  }

  if (!Number.isInteger(bcryptCost) || bcryptCost < 4 || bcryptCost > 14) {
    throw new Error("BCRYPT_COST must be an integer between 4 and 14");
  }

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("PORT must be a valid TCP port number");
  }

  if (!graphqlPath.startsWith("/")) {
    throw new Error("GRAPHQL_PATH must start with /");
  }

  if (!Number.isInteger(graphqlMaxDepth) || graphqlMaxDepth < 1 || graphqlMaxDepth > 50) {
    throw new Error("GRAPHQL_MAX_DEPTH must be an integer between 1 and 50");
  }

  if (!Number.isInteger(graphqlMaxComplexity) || graphqlMaxComplexity < 1 || graphqlMaxComplexity > 5000) {
    throw new Error("GRAPHQL_MAX_COMPLEXITY must be an integer between 1 and 5000");
  }

  if (!Number.isInteger(graphqlDefaultPageSize) || graphqlDefaultPageSize < 1) {
    throw new Error("GRAPHQL_DEFAULT_PAGE_SIZE must be a positive integer");
  }

  if (!Number.isInteger(graphqlMaxPageSize) || graphqlMaxPageSize < graphqlDefaultPageSize) {
    throw new Error("GRAPHQL_MAX_PAGE_SIZE must be greater than or equal to GRAPHQL_DEFAULT_PAGE_SIZE");
  }

  return {
    mongoUrl: rawEnv.MONGO_URL,
    secret: jwtSecret,
    jwtSecret,
    jwtExpiresIn,
    jwtIssuer,
    jwtAudience,
    bcryptCost,
    enableManualPurchases,
    port,
    clientOrigin,
    nodeEnv,
    isProduction: nodeEnv === "production",
    isTest: nodeEnv === "test",
    graphqlPath,
    graphqlIntrospection,
    graphqlIde,
    graphqlMaxDepth,
    graphqlMaxComplexity,
    graphqlDefaultPageSize,
    graphqlMaxPageSize,
    redisUrl,
    cacheEnabled,
    rateLimitEnabled,
    paymentProvider,
    paymentWebhookSecret,
    stripeSecretKey,
    stripeWebhookSecret,
    platformCommissionBps: Number.isInteger(platformCommissionBps) && platformCommissionBps >= 0 && platformCommissionBps <= 10000
      ? platformCommissionBps
      : 1500,
  };
}

const env = validateEnv();

module.exports = {
  env,
  validateEnv,
};
