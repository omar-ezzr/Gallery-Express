const postService = require("./post.service");

async function listLegacyPosts(req, res) {
  const posts = await postService.listLegacyPosts(req.city);
  return res.json(posts);
}

async function listPosts(req, res) {
  const result = await postService.listPosts(req.query);
  return res.json(result);
}

async function getPost(req, res) {
  const post = await postService.getPost(req.params.id);
  return res.json(post);
}

async function createPost(req, res) {
  const post = await postService.createPost({
    body: req.body,
    file: req.file,
    userId: req.user.id,
  });
  return res.status(201).json(post);
}

async function incrementLike(req, res) {
  const post = await postService.updateReaction(req.params.id, "LIKE", 1);
  return res.json(post);
}

async function decrementLike(req, res) {
  const post = await postService.updateReaction(req.params.id, "LIKE", -1);
  return res.json(post);
}

async function incrementHeart(req, res) {
  const post = await postService.updateReaction(req.params.id, "Heart", 1);
  return res.json(post);
}

async function decrementHeart(req, res) {
  const post = await postService.updateReaction(req.params.id, "Heart", -1);
  return res.json(post);
}

module.exports = {
  listLegacyPosts,
  listPosts,
  getPost,
  createPost,
  incrementLike,
  decrementLike,
  incrementHeart,
  decrementHeart,
};
