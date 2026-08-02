const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const migrateCity = require("../scripts/migrations/001-migrate-post-name-to-city");
const migrateOwner = require("../scripts/migrations/002-migrate-post-userID-to-ownerId");

let mongoServer;

jest.setTimeout(30000);

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({
    instance: { ip: "127.0.0.1" },
  });
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await mongoose.connection.db.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe("migration scripts", () => {
  test("001 copies name to city, is idempotent, and dry-run does not write", async () => {
    const posts = mongoose.connection.collection("posts");
    await posts.insertMany([
      { name: "Rabat", articleImage: "/preview/a.jpg", userID: new mongoose.Types.ObjectId().toString() },
      { name: "Casa", city: "Casablanca", articleImage: "/preview/b.jpg", userID: new mongoose.Types.ObjectId().toString() },
    ]);

    const dryRun = await migrateCity.up({ mongoose, dryRun: true });
    expect(dryRun.matchedCount).toBe(1);
    expect(await posts.countDocuments({ city: "Rabat" })).toBe(0);

    const first = await migrateCity.up({ mongoose, dryRun: false });
    expect(first.modifiedCount).toBe(1);
    expect(await posts.countDocuments({ city: "Rabat" })).toBe(1);

    const second = await migrateCity.up({ mongoose, dryRun: false });
    expect(second.modifiedCount).toBe(0);
  });

  test("002 converts valid userID strings and reports invalid values without overwriting ownerId", async () => {
    const posts = mongoose.connection.collection("posts");
    const validOwnerId = new mongoose.Types.ObjectId();
    const existingOwnerId = new mongoose.Types.ObjectId();
    await posts.insertMany([
      { city: "Rabat", articleImage: "/preview/a.jpg", userID: validOwnerId.toString() },
      { city: "Casa", articleImage: "/preview/b.jpg", userID: "not-valid" },
      { city: "Marrakech", articleImage: "/preview/c.jpg", userID: new mongoose.Types.ObjectId().toString(), ownerId: existingOwnerId },
    ]);

    const result = await migrateOwner.up({ mongoose, dryRun: false });
    expect(result.modifiedCount).toBe(1);
    expect(result.invalidIds).toHaveLength(1);

    const converted = await posts.findOne({ city: "Rabat" });
    expect(converted.ownerId.toString()).toBe(validOwnerId.toString());

    const untouched = await posts.findOne({ city: "Marrakech" });
    expect(untouched.ownerId.toString()).toBe(existingOwnerId.toString());

    const second = await migrateOwner.up({ mongoose, dryRun: false });
    expect(second.modifiedCount).toBe(0);
  });
});
