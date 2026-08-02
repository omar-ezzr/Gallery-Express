function getPostById(postId) {
  return require("../catalog.service").getPostById(postId);
}

module.exports = getPostById;
