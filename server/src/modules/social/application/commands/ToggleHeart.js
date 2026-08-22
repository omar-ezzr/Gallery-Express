const AppError = require("../../../../shared/errors/AppError");
const Reaction = require("../../domain/Reaction");

function toSummaryResponse(summary) {
  return {
    postId: summary.postId,
    heartCount: summary.heartCount || 0,
    reactedByCurrentUser: Boolean(summary.reactedByCurrentUser),
  };
}

async function reconcileHeartCount({ reactionRepository, catalogApi, postId, userId = "" }) {
  const summary = await reactionRepository.getSummaryByPostId(postId, userId);
  await catalogApi.reconcilePostHeartCount(postId, summary.heartCount || 0);
  return toSummaryResponse(summary);
}

function createToggleHeart({ reactionRepository, catalogApi }) {
  return async function toggleHeart({ userId, postId }) {
    const post = await catalogApi.getPostById(postId);

    if (!post) {
      throw new AppError("Post not found", 404, "POST_NOT_FOUND");
    }

    const existing = await reactionRepository.findByUserAndPost(userId, postId);

    if (existing) {
      await reactionRepository.deleteByUserAndPost(userId, postId);
    } else {
      try {
        await reactionRepository.create(Reaction.create({ userId, postId }));
      } catch (error) {
        if (error.code !== 11000) {
          throw error;
        }
      }
    }

    return reconcileHeartCount({ reactionRepository, catalogApi, postId, userId });
  };
}

module.exports = createToggleHeart;
