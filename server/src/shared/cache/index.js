const { env } = require("../../config/env");
const { createRedisClient } = require("./redisClient");
const { createCacheService } = require("./cacheService");

const redisClient = createRedisClient({
  redisUrl: env.redisUrl,
  enabled: env.cacheEnabled,
});

if (env.cacheEnabled && env.redisUrl && !env.isTest) {
  redisClient.connect().catch(() => {});
} else if (!env.redisUrl && env.cacheEnabled && !env.isTest) {
  redisClient.getClient();
}

const cacheService = createCacheService({
  redisClient,
  enabled: env.cacheEnabled,
});

module.exports = {
  redisClient,
  cacheService,
  createRedisClient,
  createCacheService,
};
