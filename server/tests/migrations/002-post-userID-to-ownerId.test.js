const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const migrateOwner = require("../../scripts/migrations/002-migrate-post-userID-to-ownerId");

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

test("002 migrates userID to ownerId and reports invalid records", async () => {
  const posts = mongoose.connection.collection("posts");
  const validOwner = new mongoose.Types.ObjectId();
  const existingOwner = new mongoose.Types.ObjectId();
  const ignoredLegacy = new mongoose.Types.ObjectId();
  await posts.insertMany([
    { city: "Rabat", userID: validOwner.toString(), articleImage: "/a.jpg" },
    { city: "Invalid", userID: "not-valid", articleImage: "/b.jpg" },
    { city: "Existing", ownerId: existingOwner, articleImage: "/c.jpg" },
    { city: "Both", userID: ignoredLegacy.toString(), ownerId: existingOwner, articleImage: "/d.jpg" },
    { city: "Missing", articleImage: "/e.jpg" },
  ]);

  const dryRun = await migrateOwner.up({ mongoose, dryRun: true });
  expect(dryRun.modifiedCount).toBe(0);
  expect(await posts.countDocuments({ ownerId: validOwner })).toBe(0);

  const first = await migrateOwner.up({ mongoose, dryRun: false });
  expect(first.modifiedCount).toBe(1);
  expect(first.invalidIds).toEqual([{ postId: expect.any(String), userID: "not-valid" }]);
  expect(await posts.countDocuments({})).toBe(5);

  const migrated = await posts.findOne({ city: "Rabat" });
  expect(migrated.ownerId.toString()).toBe(validOwner.toString());
  const both = await posts.findOne({ city: "Both" });
  expect(both.ownerId.toString()).toBe(existingOwner.toString());
  const missing = await posts.findOne({ city: "Missing" });
  expect(missing.ownerId).toBeUndefined();

  const second = await migrateOwner.up({ mongoose, dryRun: false });
  expect(second.modifiedCount).toBe(0);
});
