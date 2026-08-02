function getPosts(input) {
  return require("../catalog.service").listPosts(input);
}

module.exports = getPosts;
