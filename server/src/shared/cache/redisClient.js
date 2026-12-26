const Redis = require("ioredis");

function createRedisClient({
  redisUrl = "",
  enabled = true,
  logger = console,
  RedisClass = Redis,
} = {}) {
  let client = null;
  let ready = false;
  let warnedUnavailable = false;

  function warnOnce(message) {
    if (!warnedUnavailable) {
      warnedUnavailable = true;
      if (logger && typeof logger.warn === "function") {
        logger.warn(`[cache] ${message}`);
      }
    }
  }

  function init() {
    if (!enabled) {
      return null;
    }

    if (!redisUrl) {
      warnOnce("REDIS_URL is not configured; falling back to MongoDB without Redis caching.");
      return null;
    }

    if (client) {
      return client;
    }

    client = new RedisClass(redisUrl, {
      lazyConnect: true,
      enableOfflineQueue: false,
      maxRetriesPerRequest: 1,
      connectTimeout: 2000,
      retryStrategy(times) {
        if (times > 3) {
          return null;
        }
        return Math.min(times * 200, 1000);
      },
    });

    client.on("ready", () => {
      ready = true;
      warnedUnavailable = false;
    });

    client.on("end", () => {
      ready = false;
    });

    client.on("close", () => {
      ready = false;
    });

    client.on("error", (error) => {
      ready = false;
      warnOnce(`Redis unavailable (${error.message}); falling back gracefully to MongoDB.`);
    });

    return client;
  }

  async function connect() {
    const activeClient = init();
    if (!activeClient) {
      return false;
    }

    if (ready || activeClient.status === "ready") {
      ready = true;
      return true;
    }

    try {
      await activeClient.connect();
      ready = activeClient.status === "ready";
      return ready;
    } catch (error) {
      ready = false;
      warnOnce(`Redis connection failed (${error.message}); falling back gracefully to MongoDB.`);
      return false;
    }
  }

  function isReady() {
    if (!enabled || !client) {
      return false;
    }
    return ready || client.status === "ready";
  }

  function getClient() {
    return init();
  }

  async function disconnect() {
    if (!client) {
      return;
    }
    const current = client;
    client = null;
    ready = false;
    try {
      if (typeof current.quit === "function" && current.status === "ready") {
        await current.quit();
      } else if (typeof current.disconnect === "function") {
        current.disconnect();
      }
    } catch (_error) {
      if (typeof current.disconnect === "function") {
        current.disconnect();
      }
    }
  }

  return {
    getClient,
    connect,
    disconnect,
    isReady,
    warnOnce,
  };
}

module.exports = {
  createRedisClient,
};
