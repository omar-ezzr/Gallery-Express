function createGetReactionSummary({ reactionRepository }) {
  return async function getReactionSummary(postId, currentUserId = "") {
    const [count, currentUserReaction] = await Promise.all([
      reactionRepository.count(postId, "like"),
      currentUserId ? reactionRepository.findUserReaction(currentUserId, postId, "like") : null,
    ]);

    return {
      postId,
      reactionCount: count,
      viewerHasReacted: Boolean(currentUserReaction),
    };
  };
}

module.exports = createGetReactionSummary;
