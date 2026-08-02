function createPost(input) {
  return require("../catalog.service").createPost(input);
}

module.exports = createPost;
