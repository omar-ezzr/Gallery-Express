const { Types } = require("mongoose");

const name = "004-migrate-board-object-ids";

function objectIdOrInvalid(value) {
  if (value === null || value === undefined || value instanceof Types.ObjectId) {
    return { value, valid: true };
  }

  const text = String(value);
  return Types.ObjectId.isValid(text)
    ? { value: new Types.ObjectId(text), valid: true }
    : { value, valid: false };
}

async function migrateCollection(collection, fields, dryRun) {
  const cursor = collection.find({});
  let matchedCount = 0;
  let modifiedCount = 0;
  const invalid = [];

  for await (const doc of cursor) {
    const $set = {};
    for (const field of fields) {
      const converted = objectIdOrInvalid(doc[field]);
      if (!converted.valid) {
        invalid.push({ collection: collection.collectionName, id: doc._id.toString(), field, value: doc[field] });
        continue;
      }

      if (converted.value !== doc[field] && converted.value !== null && converted.value !== undefined) {
        $set[field] = converted.value;
      }
    }

    if (Object.keys($set).length) {
      matchedCount += 1;
      if (!dryRun) {
        const result = await collection.updateOne({ _id: doc._id }, { $set });
        modifiedCount += result.modifiedCount;
      }
    }
  }

  return { matchedCount, modifiedCount, invalid };
}

async function up({ mongoose, dryRun = false }) {
  const boards = mongoose.connection.collection("boards");
  const savedPosts = mongoose.connection.collection("saved_posts");

  const boardResult = await migrateCollection(boards, ["ownerId", "coverPostId"], dryRun);
  const savedResult = await migrateCollection(savedPosts, ["boardId", "postId", "userId"], dryRun);
  const orphanedReferences = [];

  const users = mongoose.connection.collection("admins");
  const posts = mongoose.connection.collection("posts");
  const boardCursor = boards.find({});
  for await (const board of boardCursor) {
    if (board.ownerId && objectIdOrInvalid(board.ownerId).valid && !(await users.findOne({ _id: objectIdOrInvalid(board.ownerId).value }))) {
      orphanedReferences.push({ collection: "boards", id: board._id.toString(), field: "ownerId", value: board.ownerId.toString() });
    }
    if (board.coverPostId && objectIdOrInvalid(board.coverPostId).valid && !(await posts.findOne({ _id: objectIdOrInvalid(board.coverPostId).value }))) {
      orphanedReferences.push({ collection: "boards", id: board._id.toString(), field: "coverPostId", value: board.coverPostId.toString() });
    }
  }

  const savedCursor = savedPosts.find({});
  for await (const savedPost of savedCursor) {
    if (savedPost.boardId && objectIdOrInvalid(savedPost.boardId).valid && !(await boards.findOne({ _id: objectIdOrInvalid(savedPost.boardId).value }))) {
      orphanedReferences.push({ collection: "saved_posts", id: savedPost._id.toString(), field: "boardId", value: savedPost.boardId.toString() });
    }
    if (savedPost.postId && objectIdOrInvalid(savedPost.postId).valid && !(await posts.findOne({ _id: objectIdOrInvalid(savedPost.postId).value }))) {
      orphanedReferences.push({ collection: "saved_posts", id: savedPost._id.toString(), field: "postId", value: savedPost.postId.toString() });
    }
    if (savedPost.userId && objectIdOrInvalid(savedPost.userId).valid && !(await users.findOne({ _id: objectIdOrInvalid(savedPost.userId).value }))) {
      orphanedReferences.push({ collection: "saved_posts", id: savedPost._id.toString(), field: "userId", value: savedPost.userId.toString() });
    }
  }

  return {
    matchedCount: boardResult.matchedCount + savedResult.matchedCount,
    modifiedCount: dryRun ? 0 : boardResult.modifiedCount + savedResult.modifiedCount,
    skippedCount: boardResult.invalid.length + savedResult.invalid.length + orphanedReferences.length,
    invalidReferences: [...boardResult.invalid, ...savedResult.invalid],
    orphanedReferences,
  };
}

module.exports = { name, up };
