const { Types } = require("mongoose");

const name = "002-migrate-post-userID-to-ownerId";

async function up({ mongoose, dryRun = false }) {
  const posts = mongoose.connection.collection("posts");
  const cursor = posts.find({
    $and: [
      { $or: [{ ownerId: { $exists: false } }, { ownerId: null }] },
      { userID: { $exists: true, $ne: "" } },
    ],
  });

  let matchedCount = 0;
  let modifiedCount = 0;
  const invalidIds = [];

  for await (const post of cursor) {
    matchedCount += 1;
    const legacyOwnerId = String(post.userID || "");
    if (!Types.ObjectId.isValid(legacyOwnerId)) {
      invalidIds.push({ postId: post._id.toString(), userID: legacyOwnerId });
      continue;
    }

    if (!dryRun) {
      const result = await posts.updateOne(
        { _id: post._id, $or: [{ ownerId: { $exists: false } }, { ownerId: null }] },
        { $set: { ownerId: new Types.ObjectId(legacyOwnerId) } }
      );
      modifiedCount += result.modifiedCount;
    }
  }

  return {
    matchedCount,
    modifiedCount,
    skippedCount: invalidIds.length,
    invalidIds,
  };
}

module.exports = { name, up };
