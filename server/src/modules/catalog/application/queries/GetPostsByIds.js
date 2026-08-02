function getPostsByIds(postIds) {
  return require("../catalog.service").getPostsByIds(postIds);
}

module.exports = getPostsByIds;
