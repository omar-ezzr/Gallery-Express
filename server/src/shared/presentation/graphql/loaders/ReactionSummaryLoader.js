const DataLoader = require("dataloader");

function createReactionSummaryLoader({ social, currentUserId }) {
  return new DataLoader(async (postIds) => {
    const summaries = await social.getReactionSummariesByPostIds(postIds, currentUserId || "");
    return summaries.map((summary) => ({
      heartCount: summary.heartCount || 0,
      reactedByCurrentUser: Boolean(summary.reactedByCurrentUser),
    }));
  });
}

module.exports = createReactionSummaryLoader;
