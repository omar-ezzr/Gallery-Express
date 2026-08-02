const AppError = require("../../../../shared/errors/AppError");

function normalizeReactionType() {
  return "like";
}

function createRemoveReaction({ reactionRepository, catalogApi }) {
  return async function removeReaction(userId, postId, type = "like") {
    const canonicalType = normalizeReactionType(type);
    const post = await catalogApi.getPostById(postId);

    if (!post) {
      throw new AppError("Post not found", 404, "POST_NOT_FOUND");
    }

    await reactionRepository.deleteOne({ userId, postId, type: canonicalType });
    const count = await reactionRepository.count(postId, canonicalType);
    const updatedPost = await catalogApi.reconcilePostReactionCount(postId, count);
    const [enrichedPost] = await catalogApi.enrichPostsWithOwners([updatedPost || post]);
    return enrichedPost;
  };
}

module.exports = createRemoveReaction;
