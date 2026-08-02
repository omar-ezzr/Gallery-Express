const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const migrateReactionCounters = require("../../scripts/migrations/003-migrate-reaction-counters");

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

test("003 preserves anonymous counters separately and bases reactionCount on real reactions", async () => {
  const posts = mongoose.connection.collection("posts");
  const reactions = mongoose.connection.collection("reactions");
  const postId = new mongoose.Types.ObjectId();
  await posts.insertOne({ _id: postId, city: "Rabat", LIKE: 5, Heart: 2, reactionCount: 0 });
  await reactions.insertMany([
    { userId: new mongoose.Types.ObjectId(), postId, type: "like", createdAt: new Date() },
    { userId: new mongoose.Types.ObjectId(), postId, type: "like", createdAt: new Date() },
  ]);

  const dryRun = await migrateReactionCounters.up({ mongoose, dryRun: true });
  expect(dryRun.modifiedCount).toBe(0);
  expect((await posts.findOne({ _id: postId })).legacyReactionCount).toBeUndefined();

  await migrateReactionCounters.up({ mongoose, dryRun: false });
  const migrated = await posts.findOne({ _id: postId });
  expect(migrated.legacyReactionCount).toBe(7);
  expect(migrated.reactionCount).toBe(2);

  await migrateReactionCounters.up({ mongoose, dryRun: false });
  expect(await reactions.countDocuments({ postId })).toBe(2);
});
