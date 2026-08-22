const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const migrateHeartOnlyReactions = require("../../scripts/migrations/007-heart-only-reactions");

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

test("007 converts like/heart typed reactions into heart-only reactions and is idempotent", async () => {
  const users = mongoose.connection.collection("admins");
  const posts = mongoose.connection.collection("posts");
  const reactions = mongoose.connection.collection("reactions");

  const likeUser = new mongoose.Types.ObjectId();
  const heartUser = new mongoose.Types.ObjectId();
  const migratedUser = new mongoose.Types.ObjectId();
  const orphanUser = new mongoose.Types.ObjectId();
  const postOne = new mongoose.Types.ObjectId();
  const postTwo = new mongoose.Types.ObjectId();
  const orphanPost = new mongoose.Types.ObjectId();

  await users.insertMany([
    { _id: likeUser, username: "like" },
    { _id: heartUser, username: "heart" },
    { _id: migratedUser, username: "migrated" },
  ]);
  await posts.insertMany([
    { _id: postOne, city: "Rabat", ownerId: likeUser, articleImage: "/one.jpg", likeCount: 10, heartCount: 0, reactionCount: 10, LIKE: 20, Heart: 30 },
    { _id: postTwo, city: "Casa", ownerId: heartUser, articleImage: "/two.jpg", likeCount: 5, heartCount: 99, reactionCount: 104 },
  ]);
  await reactions.insertMany([
    { userId: likeUser, postId: postOne, type: "like", createdAt: new Date(), updatedAt: new Date() },
    { userId: heartUser, postId: postOne, type: "heart", createdAt: new Date(), updatedAt: new Date() },
    { userId: migratedUser, postId: postTwo, createdAt: new Date(), updatedAt: new Date() },
    { userId: "bad-user-id", postId: postTwo, type: "like", createdAt: new Date(), updatedAt: new Date() },
    { userId: orphanUser, postId: orphanPost, type: "heart", createdAt: new Date(), updatedAt: new Date() },
  ]);
  await reactions.createIndex({ userId: 1, postId: 1 }, { unique: true, name: "user_post_unique" });

  const dryRun = await migrateHeartOnlyReactions.up({ mongoose, dryRun: true });
  expect(dryRun.modifiedCount).toBe(0);
  expect(await reactions.countDocuments({ type: { $exists: true } })).toBe(4);
  expect((await posts.findOne({ _id: postOne })).likeCount).toBe(10);

  const first = await migrateHeartOnlyReactions.up({ mongoose, dryRun: false });
  expect(first.convertedTypes).toBe(4);
  expect(first.invalidIds).toHaveLength(1);
  expect(first.orphanUserIds).toContain(orphanUser.toString());
  expect(first.orphanPostIds).toContain(orphanPost.toString());

  expect(await reactions.countDocuments({ userId: likeUser, postId: postOne })).toBe(1);
  expect(await reactions.countDocuments({ userId: heartUser, postId: postOne })).toBe(1);
  expect(await reactions.countDocuments({ type: { $exists: true } })).toBe(0);

  const migratedPostOne = await posts.findOne({ _id: postOne });
  expect(migratedPostOne.heartCount).toBe(2);
  expect(migratedPostOne.likeCount).toBeUndefined();
  expect(migratedPostOne.reactionCount).toBeUndefined();
  expect(migratedPostOne.LIKE).toBe(20);
  expect(migratedPostOne.Heart).toBe(30);

  const migratedPostTwo = await posts.findOne({ _id: postTwo });
  expect(migratedPostTwo.heartCount).toBe(1);
  expect(migratedPostTwo.likeCount).toBeUndefined();
  expect(migratedPostTwo.reactionCount).toBeUndefined();

  expect(await posts.countDocuments({})).toBe(2);
  const indexes = await reactions.indexes();
  expect(indexes.some((index) => index.unique && JSON.stringify(index.key) === JSON.stringify({ userId: 1, postId: 1 }))).toBe(true);

  const second = await migrateHeartOnlyReactions.up({ mongoose, dryRun: false });
  expect(second.modifiedCount).toBe(0);
  expect(await reactions.countDocuments({})).toBe(5);
});
