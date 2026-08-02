const DataLoader = require("dataloader");

function createReactionSummaryLoader({ social, currentUserId }) {
  return new DataLoader(async (postIds) => Promise.all(postIds.map((postId) => (
    social.getReactionSummary(postId, currentUserId || "").then((summary) => ({
      count: summary.reactionCount,
      reactedByCurrentUser: summary.viewerHasReacted,
    }))
  ))));
}

module.exports = createReactionSummaryLoader;
