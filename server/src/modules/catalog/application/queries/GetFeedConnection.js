const { feedCacheKey, FEED_CACHE_TTL_SECONDS } = require("../cacheKeys");

function createGetFeedConnection({
  postRepository,
  encodeCursor,
  decodeCursor,
  maxPageSize,
  defaultPageSize,
  cacheService = null,
}) {
  return async function getFeedConnection(input = {}) {
    const first = Math.min(
      Math.max(Number.parseInt(input.first || defaultPageSize, 10), 1),
      maxPageSize
    );
    const after = input.after ? decodeCursor(input.after) : null;
    const tags = Array.isArray(input.tags) ? input.tags : [];

    const cacheKey = feedCacheKey({
      first,
      after: input.after || "",
      city: input.city,
      search: input.search,
      ownerId: input.ownerId,
      tags,
    });

    if (cacheService) {
      const cached = await cacheService.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const result = await postRepository.findFeedConnection({
      first,
      after,
      city: input.city,
      search: input.search,
      ownerId: input.ownerId,
      tags,
    });

    const items = result.items;
    const endCursor = items.length
      ? encodeCursor({
        createdAt: items[items.length - 1].createdAt,
        id: items[items.length - 1].id,
      })
      : null;

    const connection = {
      items,
      hasNextPage: result.hasNextPage,
      endCursor,
      totalCount: result.totalCount,
    };

    if (cacheService) {
      await cacheService.set(cacheKey, connection, FEED_CACHE_TTL_SECONDS);
    }

    return connection;
  };
}

module.exports = createGetFeedConnection;
