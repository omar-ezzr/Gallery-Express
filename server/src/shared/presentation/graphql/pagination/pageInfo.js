function createPageInfo({ hasNextPage, endCursor }) {
  return {
    hasNextPage: Boolean(hasNextPage),
    endCursor: endCursor || null,
  };
}

module.exports = {
  createPageInfo,
};
