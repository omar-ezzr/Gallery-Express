const { rateLimit, MemoryStore, ipKeyGenerator } = require("express-rate-limit");
const { RedisStore } = require("rate-limit-redis");
const { env } = require("../../config/env");
const { redisClient: defaultRedisClient } = require("../cache");
const { tryVerifyBearerToken } = require("../auth/tokenVerifier");

const EXCLUDED_PATHS = new Set([
  "/health",
  "/health/live",
  "/health/ready",
  "/metrics",
]);

function isExcludedPath(req) {
  const rawPath = (req.originalUrl || req.path || "").split("?")[0];
  return EXCLUDED_PATHS.has(req.path) || EXCLUDED_PATHS.has(rawPath);
}

function getIpKey(req) {
  const ip = req.ip || req.socket?.remoteAddress || "127.0.0.1";
  return `ip:${ipKeyGenerator(ip)}`;
}

function getUserOrIpKey(req) {
  const userId = req.user?.id || tryVerifyBearerToken(req.headers?.authorization)?.id;
  if (userId) {
    return `user:${userId}`;
  }
  return getIpKey(req);
}

function createFailOpenStore({ prefix, redisClient, useRedis }) {
  const memoryStore = new MemoryStore();
  let redisStore = null;

  if (useRedis && redisClient && typeof redisClient.getClient === "function") {
    const rawClient = redisClient.getClient();
    if (rawClient) {
      redisStore = new RedisStore({
        prefix,
        sendCommand: (...args) => rawClient.call(...args),
      });
    }
  }

  function isRedisActive() {
    return Boolean(redisStore && redisClient && typeof redisClient.isReady === "function" && redisClient.isReady());
  }

  return {
    init(options) {
      memoryStore.init(options);
      if (redisStore && typeof redisStore.init === "function") {
        redisStore.init(options);
      }
    },
    async increment(key) {
      if (isRedisActive()) {
        try {
          return await redisStore.increment(key);
        } catch (_error) {
          return memoryStore.increment(key);
        }
      }
      return memoryStore.increment(key);
    },
    async decrement(key) {
      if (isRedisActive()) {
        try {
          return await redisStore.decrement(key);
        } catch (_error) {
          return memoryStore.decrement(key);
        }
      }
      return memoryStore.decrement(key);
    },
    async resetKey(key) {
      if (isRedisActive()) {
        try {
          await redisStore.resetKey(key);
        } catch (_error) {
          // fall through to memoryStore reset
        }
      }
      return memoryStore.resetKey(key);
    },
  };
}

function createRateLimiter({
  windowMs,
  limit,
  prefix = "rl:",
  keyBy = "userOrIp",
  message = "Too many requests, please try again later.",
  enabled = env.rateLimitEnabled,
  redisClient = defaultRedisClient,
  useRedis = !env.isTest && Boolean(env.redisUrl),
} = {}) {
  if (!enabled) {
    return (_req, _res, next) => next();
  }

  const store = createFailOpenStore({ prefix, redisClient, useRedis });

  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store,
    skip: (req) => isExcludedPath(req),
    keyGenerator: keyBy === "ip" ? getIpKey : getUserOrIpKey,
    handler: (req, res) => {
      const requestId = req.id || req.headers["x-request-id"] || null;
      return res.status(429).json({
        success: false,
        message,
        code: "RATE_LIMIT_EXCEEDED",
        error: {
          code: "RATE_LIMIT_EXCEEDED",
          message,
          details: null,
          requestId,
        },
      });
    },
  });
}

function createTieredRateLimiters(overrides = {}) {
  const shared = {
    enabled: overrides.enabled ?? env.rateLimitEnabled,
    redisClient: overrides.redisClient ?? defaultRedisClient,
    useRedis: overrides.useRedis ?? (!env.isTest && Boolean(env.redisUrl)),
  };

  return {
    authRateLimiter: createRateLimiter({
      ...shared,
      windowMs: 15 * 60 * 1000,
      limit: overrides.authLimit ?? 10,
      prefix: "rl:auth:",
      keyBy: "ip",
      message: "Too many authentication attempts, please try again later.",
    }),
    uploadDownloadRateLimiter: createRateLimiter({
      ...shared,
      windowMs: 15 * 60 * 1000,
      limit: overrides.uploadDownloadLimit ?? 25,
      prefix: "rl:upload-download:",
      keyBy: "userOrIp",
      message: "Too many upload or download requests, please try again later.",
    }),
    socialBoardWriteRateLimiter: createRateLimiter({
      ...shared,
      windowMs: 60 * 1000,
      limit: overrides.socialBoardWriteLimit ?? 60,
      prefix: "rl:social-board:",
      keyBy: "userOrIp",
      message: "Too many write requests, please slow down and try again.",
    }),
    graphqlRateLimiter: createRateLimiter({
      ...shared,
      windowMs: 60 * 1000,
      limit: overrides.graphqlLimit ?? 150,
      prefix: "rl:graphql:",
      keyBy: "userOrIp",
      message: "Too many GraphQL requests, please try again later.",
    }),
  };
}

const defaultLimiters = createTieredRateLimiters();

module.exports = {
  EXCLUDED_PATHS,
  isExcludedPath,
  getIpKey,
  getUserOrIpKey,
  createRateLimiter,
  createTieredRateLimiters,
  ...defaultLimiters,
};
