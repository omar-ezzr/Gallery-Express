function createGetFeedConnection({ postRepository, encodeCursor, decodeCursor, maxPageSize, defaultPageSize }) {
  return async function getFeedConnection(input = {}) {
    const first = Math.min(
      Math.max(Number.parseInt(input.first || defaultPageSize, 10), 1),
      maxPageSize
    );
    const after = input.after ? decodeCursor(input.after) : null;
    const tags = Array.isArray(input.tags) ? input.tags : [];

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

    return {
      items,
      hasNextPage: result.hasNextPage,
      endCursor,
      totalCount: result.totalCount,
    };
  };
}

module.exports = createGetFeedConnection;
