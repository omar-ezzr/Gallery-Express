const catalogModule = require("../../index");

async function listLegacyPosts(req, res) {
  const posts = await catalogModule.listLegacyPosts(req.city, req.user?.id || "");
  return res.json(posts);
}

async function listPosts(req, res) {
  const result = await catalogModule.listPosts({ ...req.query, viewerId: req.user?.id || "" });
  return res.json(result);
}

async function getPost(req, res) {
  const post = await catalogModule.getPost(req.params.id, req.user?.id || "");
  return res.json(post);
}

async function createPost(req, res) {
  const post = await catalogModule.createPost({
    body: req.body,
    file: req.file,
    userId: req.user.id,
  });
  return res.status(201).json(post);
}

module.exports = {
  listLegacyPosts,
  listPosts,
  getPost,
  createPost,
};
