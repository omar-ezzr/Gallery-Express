const name = "006-single-choice-reactions";

function isObjectId(mongoose, value) {
  return mongoose.Types.ObjectId.isValid(value);
}

function toKey(value) {
  return value?.toString?.() || String(value);
}

function dateValue(value) {
  return value ? new Date(value).getTime() || 0 : 0;
}

function compareReaction(left, right) {
  const updatedDiff = dateValue(left.updatedAt) - dateValue(right.updatedAt);
  if (updatedDiff !== 0) {
    return updatedDiff;
  }

  const createdDiff = dateValue(left.createdAt) - dateValue(right.createdAt);
  if (createdDiff !== 0) {
    return createdDiff;
  }

  return toKey(left._id).localeCompare(toKey(right._id));
}

function summarizeCounts(reactions) {
  const byPostId = new Map();
  reactions.forEach((reaction) => {
    if (reaction.type !== "like" && reaction.type !== "heart") {
      return;
    }
    const postId = toKey(reaction.postId);
    if (!byPostId.has(postId)) {
      byPostId.set(postId, { likeCount: 0, heartCount: 0 });
    }
    const counts = byPostId.get(postId);
    if (reaction.type === "like") {
      counts.likeCount += 1;
    } else {
      counts.heartCount += 1;
    }
  });
  return byPostId;
}

async function dropOldIndex(reactions, dryRun) {
  const indexes = await reactions.indexes();
  const oldIndex = indexes.find((index) => (
    JSON.stringify(index.key) === JSON.stringify({ userId: 1, postId: 1, type: 1 })
  ));

  if (oldIndex && !dryRun) {
    await reactions.dropIndex(oldIndex.name);
  }

  return Boolean(oldIndex);
}

async function createCanonicalIndex(reactions, dryRun) {
  const indexes = await reactions.indexes();
  const existing = indexes.find((index) => (
    JSON.stringify(index.key) === JSON.stringify({ userId: 1, postId: 1 })
  ));

  if (!existing && !dryRun) {
    await reactions.createIndex({ userId: 1, postId: 1 }, { unique: true });
  }

  return Boolean(existing);
}

async function up({ mongoose, dryRun = false }) {
  const posts = mongoose.connection.collection("posts");
  const reactions = mongoose.connection.collection("reactions");
  const users = mongoose.connection.collection("admins");

  const allReactions = await reactions.find({}).sort({ _id: 1 }).toArray();
  const invalidIds = [];
  const groups = new Map();

  allReactions.forEach((reaction) => {
    const userId = toKey(reaction.userId);
    const postId = toKey(reaction.postId);
    if (!isObjectId(mongoose, userId) || !isObjectId(mongoose, postId)) {
      invalidIds.push({ reactionId: toKey(reaction._id), userId, postId });
      return;
    }

    const key = `${userId}:${postId}`;
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(reaction);
  });

  const duplicates = [];
  const deleteIds = [];
  groups.forEach((items) => {
    if (items.length <= 1) {
      return;
    }
    const winner = items.reduce((latest, item) => (compareReaction(latest, item) >= 0 ? latest : item));
    const extras = items.filter((item) => toKey(item._id) !== toKey(winner._id));
    duplicates.push({
      userId: toKey(winner.userId),
      postId: toKey(winner.postId),
      keptReactionId: toKey(winner._id),
      keptType: winner.type,
      removedReactionIds: extras.map((item) => toKey(item._id)),
    });
    extras.forEach((item) => deleteIds.push(item._id));
  });

  const validUserIds = Array.from(new Set(allReactions
    .map((reaction) => toKey(reaction.userId))
    .filter((id) => isObjectId(mongoose, id))));
  const validPostIds = Array.from(new Set(allReactions
    .map((reaction) => toKey(reaction.postId))
    .filter((id) => isObjectId(mongoose, id))));

  const [existingUsers, existingPosts] = await Promise.all([
    users.find({ _id: { $in: validUserIds.map((id) => new mongoose.Types.ObjectId(id)) } }).project({ _id: 1 }).toArray(),
    posts.find({ _id: { $in: validPostIds.map((id) => new mongoose.Types.ObjectId(id)) } }).project({ _id: 1 }).toArray(),
  ]);
  const existingUserIds = new Set(existingUsers.map((user) => toKey(user._id)));
  const existingPostIds = new Set(existingPosts.map((post) => toKey(post._id)));
  const orphanUserIds = validUserIds.filter((id) => !existingUserIds.has(id));
  const orphanPostIds = validPostIds.filter((id) => !existingPostIds.has(id));

  let modifiedCount = 0;
  if (deleteIds.length && !dryRun) {
    const result = await reactions.deleteMany({ _id: { $in: deleteIds } });
    modifiedCount += result.deletedCount;
  }

  const reactionsAfterDedup = dryRun
    ? allReactions.filter((reaction) => !deleteIds.some((id) => toKey(id) === toKey(reaction._id)))
    : await reactions.find({}).toArray();
  const countsByPostId = summarizeCounts(reactionsAfterDedup);
  const allPosts = await posts.find({}).project({ _id: 1, likeCount: 1, heartCount: 1, reactionCount: 1, LIKE: 1, Heart: 1, legacyReactionCount: 1 }).toArray();

  for (const post of allPosts) {
    const counts = countsByPostId.get(toKey(post._id)) || { likeCount: 0, heartCount: 0 };
    const reactionCount = counts.likeCount + counts.heartCount;
    const update = {
      likeCount: counts.likeCount,
      heartCount: counts.heartCount,
      reactionCount,
    };

    if ((post.LIKE > 0 || post.Heart > 0) && post.legacyReactionCount == null) {
      update.legacyReactionCount = (post.LIKE || 0) + (post.Heart || 0);
    }

    const differs = post.likeCount !== update.likeCount
      || post.heartCount !== update.heartCount
      || post.reactionCount !== update.reactionCount
      || (update.legacyReactionCount != null && post.legacyReactionCount !== update.legacyReactionCount);

    if (differs && !dryRun) {
      const result = await posts.updateOne({ _id: post._id }, { $set: update });
      modifiedCount += result.modifiedCount;
    }
    if (differs && dryRun) {
      modifiedCount += 0;
    }
  }

  const oldIndexFound = await dropOldIndex(reactions, dryRun);
  const canonicalIndexAlreadyExisted = await createCanonicalIndex(reactions, dryRun);

  return {
    matchedCount: duplicates.length + allPosts.length,
    modifiedCount: dryRun ? 0 : modifiedCount,
    skippedCount: 0,
    duplicateGroups: duplicates,
    invalidIds,
    orphanUserIds,
    orphanPostIds,
    oldIndexFound,
    canonicalIndexAlreadyExisted,
    conflictResolution: "Keep latest updatedAt, then latest createdAt, then lexicographically latest _id.",
    note: "Counters are rebuilt from Reaction documents only; legacy anonymous LIKE/Heart counters are preserved as legacyReactionCount when needed.",
  };
}

module.exports = { name, up, compareReaction };
