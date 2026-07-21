const Post = require("./post.model");

function publicPostQuery(query = {}) {
  return Post.find(query).select("-originalFilePath");
}

function findPublicById(postId) {
  return Post.findById(postId).select("-originalFilePath");
}

function findPrivateById(postId) {
  return Post.findById(postId).select("+originalFilePath");
}

function count(query = {}) {
  return Post.countDocuments(query);
}

function create(data) {
  return Post.create(data);
}

async function updateReaction(postId, field, delta) {
  if (delta > 0) {
    return Post.findByIdAndUpdate(
      postId,
      { $inc: { [field]: 1 } },
      { new: true, runValidators: true }
    ).select("-originalFilePath");
  }

  const updated = await Post.findOneAndUpdate(
    { _id: postId, [field]: { $gt: 0 } },
    { $inc: { [field]: -1 } },
    { new: true, runValidators: true }
  ).select("-originalFilePath");

  if (updated) {
    return updated;
  }

  return Post.findById(postId).select("-originalFilePath");
}

module.exports = {
  publicPostQuery,
  findPublicById,
  findPrivateById,
  count,
  create,
  updateReaction,
};
