function createCacheService({
  redisClient = null,
  enabled = true,
  logger = console,
} = {}) {
  let warned = false;

  function warnOnce(message) {
    if (redisClient && typeof redisClient.warnOnce === "function") {
      redisClient.warnOnce(message);
      return;
    }
    if (!warned) {
      warned = true;
      if (logger && typeof logger.warn === "function") {
        logger.warn(`[cache] ${message}`);
      }
    }
  }

  function getActiveClient() {
    if (!enabled || !redisClient) {
      return null;
    }

    if (typeof redisClient.isReady === "function" && !redisClient.isReady()) {
      return null;
    }

    if (typeof redisClient.getClient === "function") {
      return redisClient.getClient();
    }

    return redisClient;
  }

  function isReady() {
    if (!enabled || !redisClient) {
      return false;
    }
    if (typeof redisClient.isReady === "function") {
      return Boolean(redisClient.isReady());
    }
    return true;
  }

  async function get(key) {
    const client = getActiveClient();
    if (!client) {
      return null;
    }

    try {
      const raw = await client.get(key);
      if (raw === null || raw === undefined) {
        return null;
      }
      return JSON.parse(raw);
    } catch (error) {
      warnOnce(`Cache get failed (${error.message}); falling back to MongoDB.`);
      return null;
    }
  }

  async function set(key, value, ttlSeconds) {
    const client = getActiveClient();
    if (!client) {
      return false;
    }

    try {
      const serialized = JSON.stringify(value);
      if (Number.isFinite(ttlSeconds) && ttlSeconds > 0) {
        await client.set(key, serialized, "EX", Math.floor(ttlSeconds));
      } else {
        await client.set(key, serialized);
      }
      return true;
    } catch (error) {
      warnOnce(`Cache set failed (${error.message}); continuing without caching.`);
      return false;
    }
  }

  async function del(keys) {
    const client = getActiveClient();
    if (!client) {
      return 0;
    }

    const keyList = Array.isArray(keys) ? keys.filter(Boolean) : [keys].filter(Boolean);
    if (!keyList.length) {
      return 0;
    }

    try {
      return await client.del(...keyList);
    } catch (error) {
      warnOnce(`Cache del failed (${error.message}); continuing.`);
      return 0;
    }
  }

  async function delByPrefix(prefix) {
    const client = getActiveClient();
    if (!client || !prefix) {
      return 0;
    }

    try {
      let cursor = "0";
      let deletedCount = 0;
      const pattern = `${prefix}*`;

      do {
        const [nextCursor, keys] = await client.scan(cursor, "MATCH", pattern, "COUNT", 100);
        cursor = String(nextCursor);
        if (Array.isArray(keys) && keys.length > 0) {
          deletedCount += await client.del(...keys);
        }
      } while (cursor !== "0");

      return deletedCount;
    } catch (error) {
      warnOnce(`Cache delByPrefix failed (${error.message}); continuing.`);
      return 0;
    }
  }

  async function disconnect() {
    if (redisClient && typeof redisClient.disconnect === "function") {
      await redisClient.disconnect();
    }
  }

  return {
    get,
    set,
    del,
    delByPrefix,
    isReady,
    disconnect,
  };
}

module.exports = {
  createCacheService,
};
