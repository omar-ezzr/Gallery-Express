function createGetReactionSummary({ reactionRepository }) {
  return async function getReactionSummary(postId, currentUserId = "") {
    return reactionRepository.getSummaryByPostId(postId, currentUserId);
  };
}

module.exports = createGetReactionSummary;
