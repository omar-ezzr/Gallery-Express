const AppError = require("../../../../shared/errors/AppError");

function normalizeReactionType() {
  return "like";
}

function createAddReaction({ reactionRepository, catalogApi }) {
  return async function addReaction(userId, postId, type = "like") {
    const canonicalType = normalizeReactionType(type);
    const post = await catalogApi.getPostById(postId);

    if (!post) {
      throw new AppError("Post not found", 404, "POST_NOT_FOUND");
    }

    const existingReaction = await reactionRepository.findUserReaction(userId, postId, canonicalType);
    if (existingReaction) {
      const count = await reactionRepository.count(postId, canonicalType);
      const currentPost = await catalogApi.reconcilePostReactionCount(postId, count);
      const [enrichedPost] = await catalogApi.enrichPostsWithOwners([currentPost || post]);
      return enrichedPost;
    }

    try {
      await reactionRepository.create({ userId, postId, type: canonicalType });
    } catch (error) {
      if (error.code !== 11000) {
        throw error;
      }
    }

    const count = await reactionRepository.count(postId, canonicalType);
    const updatedPost = await catalogApi.reconcilePostReactionCount(postId, count);
    const [enrichedPost] = await catalogApi.enrichPostsWithOwners([updatedPost || post]);
    return enrichedPost;
  };
}

module.exports = createAddReaction;
