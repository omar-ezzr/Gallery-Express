const name = "007-heart-only-reactions";

function toKey(value) {
  return value?.toString?.() || String(value);
}

function isObjectId(mongoose, value) {
  return mongoose.Types.ObjectId.isValid(value);
}

async function ensureCanonicalIndex(reactions, dryRun) {
  const indexes = await reactions.indexes();
  const canonical = indexes.find((index) => (
    JSON.stringify(index.key) === JSON.stringify({ userId: 1, postId: 1 })
  ));

  if (!canonical && !dryRun) {
    await reactions.createIndex({ userId: 1, postId: 1 }, { unique: true });
  }

  return Boolean(canonical);
}

function countByPost(reactions) {
  const byPostId = new Map();
  reactions.forEach((reaction) => {
    const postId = toKey(reaction.postId);
    byPostId.set(postId, (byPostId.get(postId) || 0) + 1);
  });
  return byPostId;
}

async function up({ mongoose, dryRun = false }) {
  const posts = mongoose.connection.collection("posts");
  const reactions = mongoose.connection.collection("reactions");
  const users = mongoose.connection.collection("admins");

  const allReactions = await reactions.find({}).sort({ _id: 1 }).toArray();
  const invalidIds = [];
  const validReactions = [];

  allReactions.forEach((reaction) => {
    const userId = toKey(reaction.userId);
    const postId = toKey(reaction.postId);
    if (!isObjectId(mongoose, userId) || !isObjectId(mongoose, postId)) {
      invalidIds.push({ reactionId: toKey(reaction._id), userId, postId });
      return;
    }
    validReactions.push(reaction);
  });

  const validUserIds = Array.from(new Set(validReactions.map((reaction) => toKey(reaction.userId))));
  const validPostIds = Array.from(new Set(validReactions.map((reaction) => toKey(reaction.postId))));
  const [existingUsers, existingPosts] = await Promise.all([
    users.find({ _id: { $in: validUserIds.map((id) => new mongoose.Types.ObjectId(id)) } }).project({ _id: 1 }).toArray(),
    posts.find({ _id: { $in: validPostIds.map((id) => new mongoose.Types.ObjectId(id)) } }).project({ _id: 1 }).toArray(),
  ]);
  const existingUserIds = new Set(existingUsers.map((user) => toKey(user._id)));
  const existingPostIds = new Set(existingPosts.map((post) => toKey(post._id)));
  const orphanUserIds = validUserIds.filter((id) => !existingUserIds.has(id));
  const orphanPostIds = validPostIds.filter((id) => !existingPostIds.has(id));

  let modifiedCount = 0;
  const typedReactionIds = allReactions
    .filter((reaction) => Object.prototype.hasOwnProperty.call(reaction, "type"))
    .map((reaction) => reaction._id);

  if (typedReactionIds.length && !dryRun) {
    const result = await reactions.updateMany(
      { _id: { $in: typedReactionIds } },
      { $unset: { type: "" } }
    );
    modifiedCount += result.modifiedCount;
  }

  const postCounts = countByPost(validReactions);
  const allPosts = await posts.find({}).project({ _id: 1, heartCount: 1, likeCount: 1, reactionCount: 1 }).toArray();
  for (const post of allPosts) {
    const heartCount = postCounts.get(toKey(post._id)) || 0;
    const update = {
      $set: { heartCount },
      $unset: { likeCount: "", reactionCount: "" },
    };

    const differs = post.heartCount !== heartCount
      || Object.prototype.hasOwnProperty.call(post, "likeCount")
      || Object.prototype.hasOwnProperty.call(post, "reactionCount");

    if (differs && !dryRun) {
      const result = await posts.updateOne({ _id: post._id }, update);
      modifiedCount += result.modifiedCount;
    }
  }

  const canonicalIndexAlreadyExisted = await ensureCanonicalIndex(reactions, dryRun);

  return {
    matchedCount: typedReactionIds.length + allPosts.length,
    modifiedCount: dryRun ? 0 : modifiedCount,
    skippedCount: 0,
    convertedTypes: typedReactionIds.length,
    invalidIds,
    orphanUserIds,
    orphanPostIds,
    canonicalIndexAlreadyExisted,
    note: "Existing like and heart reaction documents become generic Heart/Favorite reactions; no anonymous ownership is fabricated.",
  };
}

module.exports = { name, up };
