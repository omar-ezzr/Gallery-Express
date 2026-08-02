const name = "003-migrate-reaction-counters";

async function up({ mongoose, dryRun = false }) {
  const posts = mongoose.connection.collection("posts");
  const reactions = mongoose.connection.collection("reactions");

  const legacyFilter = {
    $or: [
      { LIKE: { $gt: 0 } },
      { Heart: { $gt: 0 } },
    ],
  };
  const legacyMatched = await posts.countDocuments(legacyFilter);

  let modifiedCount = 0;
  if (!dryRun && legacyMatched > 0) {
    const legacyResult = await posts.updateMany(legacyFilter, [{
      $set: {
        legacyReactionCount: { $add: [{ $ifNull: ["$LIKE", 0] }, { $ifNull: ["$Heart", 0] }] },
      },
    }]);
    modifiedCount += legacyResult.modifiedCount;
  }

  const grouped = await reactions.aggregate([
    { $match: { type: "like" } },
    { $group: { _id: "$postId", count: { $sum: 1 } } },
  ]).toArray();

  if (!dryRun) {
    for (const item of grouped) {
      const result = await posts.updateOne(
        { _id: item._id },
        { $set: { reactionCount: item.count } }
      );
      modifiedCount += result.modifiedCount;
    }
  }

  return {
    matchedCount: legacyMatched + grouped.length,
    modifiedCount: dryRun ? 0 : modifiedCount,
    skippedCount: 0,
    note: "Anonymous LIKE/Heart ownership cannot be reconstructed; only aggregate legacyReactionCount is preserved.",
  };
}

module.exports = { name, up };
