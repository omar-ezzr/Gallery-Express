const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const migrateSingleChoiceReactions = require("../../scripts/migrations/006-single-choice-reactions");

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1" } });
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await mongoose.connection.db.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test("006 deduplicates reactions, migrates indexes, rebuilds counters, reports unsafe records, and is idempotent", async () => {
  const users = mongoose.connection.collection("admins");
  const posts = mongoose.connection.collection("posts");
  const reactions = mongoose.connection.collection("reactions");

  const userLike = new mongoose.Types.ObjectId();
  const userHeart = new mongoose.Types.ObjectId();
  const userSwitch = new mongoose.Types.ObjectId();
  const userTie = new mongoose.Types.ObjectId();
  const userDuplicateType = new mongoose.Types.ObjectId();
  const orphanUser = new mongoose.Types.ObjectId();
  const postOne = new mongoose.Types.ObjectId();
  const postTwo = new mongoose.Types.ObjectId();
  const orphanPost = new mongoose.Types.ObjectId();
  const now = new Date("2026-08-22T10:00:00.000Z");

  await users.insertMany([
    { _id: userLike, username: "like" },
    { _id: userHeart, username: "heart" },
    { _id: userSwitch, username: "switch" },
    { _id: userTie, username: "tie" },
    { _id: userDuplicateType, username: "dupe" },
  ]);
  await posts.insertMany([
    { _id: postOne, city: "Rabat", ownerId: userLike, articleImage: "/one.jpg", LIKE: 99, Heart: 88 },
    { _id: postTwo, city: "Casa", ownerId: userHeart, articleImage: "/two.jpg", likeCount: 7, heartCount: 7, reactionCount: 14 },
  ]);

  const lowerTieId = new mongoose.Types.ObjectId("000000000000000000000001");
  const higherTieId = new mongoose.Types.ObjectId("000000000000000000000002");
  await reactions.insertMany([
    { userId: userLike, postId: postOne, type: "like", createdAt: now, updatedAt: now },
    { userId: userHeart, postId: postOne, type: "heart", createdAt: now, updatedAt: now },
    { userId: userSwitch, postId: postOne, type: "like", createdAt: new Date("2026-08-22T10:01:00Z"), updatedAt: new Date("2026-08-22T10:01:00Z") },
    { userId: userSwitch, postId: postOne, type: "heart", createdAt: new Date("2026-08-22T10:02:00Z"), updatedAt: new Date("2026-08-22T10:02:00Z") },
    { _id: lowerTieId, userId: userTie, postId: postTwo, type: "like", createdAt: now, updatedAt: now },
    { _id: higherTieId, userId: userTie, postId: postTwo, type: "heart", createdAt: now, updatedAt: now },
    { userId: userDuplicateType, postId: postTwo, type: "like", createdAt: new Date("2026-08-22T10:03:00Z"), updatedAt: new Date("2026-08-22T10:03:00Z") },
    { userId: userDuplicateType, postId: postTwo, type: "like", createdAt: new Date("2026-08-22T10:04:00Z"), updatedAt: new Date("2026-08-22T10:04:00Z") },
    { userId: "not-an-object-id", postId: postOne, type: "like", createdAt: now, updatedAt: now },
    { userId: orphanUser, postId: orphanPost, type: "heart", createdAt: now, updatedAt: now },
  ]);
  await reactions.createIndex({ userId: 1, postId: 1, type: 1 }, { name: "old_reaction_unique" });

  const dryRun = await migrateSingleChoiceReactions.up({ mongoose, dryRun: true });
  expect(dryRun.modifiedCount).toBe(0);
  expect(await reactions.countDocuments({})).toBe(10);
  expect(await reactions.indexExists("old_reaction_unique")).toBe(true);

  const first = await migrateSingleChoiceReactions.up({ mongoose, dryRun: false });
  expect(first.duplicateGroups).toHaveLength(3);
  expect(first.invalidIds).toHaveLength(1);
  expect(first.orphanUserIds).toContain(orphanUser.toString());
  expect(first.orphanPostIds).toContain(orphanPost.toString());

  expect(await reactions.countDocuments({ userId: userSwitch, postId: postOne })).toBe(1);
  expect(await reactions.findOne({ userId: userSwitch, postId: postOne })).toMatchObject({ type: "heart" });
  expect(await reactions.findOne({ _id: higherTieId })).toMatchObject({ type: "heart" });
  expect(await reactions.findOne({ _id: lowerTieId })).toBeNull();
  expect(await reactions.countDocuments({ userId: userDuplicateType, postId: postTwo })).toBe(1);

  const migratedPostOne = await posts.findOne({ _id: postOne });
  expect(migratedPostOne.likeCount).toBe(2);
  expect(migratedPostOne.heartCount).toBe(2);
  expect(migratedPostOne.reactionCount).toBe(4);
  expect(migratedPostOne.legacyReactionCount).toBe(187);

  const migratedPostTwo = await posts.findOne({ _id: postTwo });
  expect(migratedPostTwo.likeCount).toBe(1);
  expect(migratedPostTwo.heartCount).toBe(1);
  expect(migratedPostTwo.reactionCount).toBe(2);

  expect(await posts.countDocuments({})).toBe(2);
  const indexes = await reactions.indexes();
  expect(indexes.some((index) => JSON.stringify(index.key) === JSON.stringify({ userId: 1, postId: 1, type: 1 }))).toBe(false);
  expect(indexes.some((index) => index.unique && JSON.stringify(index.key) === JSON.stringify({ userId: 1, postId: 1 }))).toBe(true);

  const second = await migrateSingleChoiceReactions.up({ mongoose, dryRun: false });
  expect(second.modifiedCount).toBe(0);
  expect(await reactions.countDocuments({})).toBe(7);
});
