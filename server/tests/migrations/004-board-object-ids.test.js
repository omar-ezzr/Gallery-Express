const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const migrateBoards = require("../../scripts/migrations/004-migrate-board-object-ids");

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

test("004 converts board relationships, reports invalid/orphaned refs, and is idempotent", async () => {
  const users = mongoose.connection.collection("admins");
  const posts = mongoose.connection.collection("posts");
  const boards = mongoose.connection.collection("boards");
  const savedPosts = mongoose.connection.collection("saved_posts");
  const userId = new mongoose.Types.ObjectId();
  const postId = new mongoose.Types.ObjectId();
  const boardId = new mongoose.Types.ObjectId();
  await users.insertOne({ _id: userId, username: "owner", passwordHash: "hash" });
  await posts.insertOne({ _id: postId, city: "Rabat", ownerId: userId, articleImage: "/p.jpg" });
  await boards.insertMany([
    { _id: boardId, title: "Board", ownerId: userId.toString(), coverPostId: postId.toString() },
    { title: "Invalid", ownerId: "invalid-owner" },
    { title: "Orphan", ownerId: new mongoose.Types.ObjectId().toString() },
  ]);
  await savedPosts.insertOne({ boardId: boardId.toString(), postId: postId.toString(), userId: userId.toString() });

  const dryRun = await migrateBoards.up({ mongoose, dryRun: true });
  expect(dryRun.modifiedCount).toBe(0);

  const first = await migrateBoards.up({ mongoose, dryRun: false });
  expect(first.invalidReferences.length).toBeGreaterThan(0);
  expect(first.orphanedReferences.length).toBeGreaterThan(0);
  expect(await boards.countDocuments({ title: "Invalid" })).toBe(1);

  const migratedBoard = await boards.findOne({ _id: boardId });
  expect(migratedBoard.ownerId).toBeInstanceOf(mongoose.Types.ObjectId);
  const saved = await savedPosts.findOne({ boardId });
  expect(saved.postId).toBeInstanceOf(mongoose.Types.ObjectId);

  const second = await migrateBoards.up({ mongoose, dryRun: false });
  expect(second.modifiedCount).toBe(0);
});
