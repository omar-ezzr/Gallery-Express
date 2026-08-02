const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const migrateCity = require("../../scripts/migrations/001-migrate-post-name-to-city");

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

test("001 migrates name to city without overwrite or deletion", async () => {
  const posts = mongoose.connection.collection("posts");
  await posts.insertMany([
    { name: "Rabat", articleImage: "/a.jpg" },
    { city: "Casablanca", articleImage: "/b.jpg" },
    { name: "Casa", city: "Existing city", articleImage: "/c.jpg" },
    { articleImage: "/d.jpg" },
  ]);

  const dryRun = await migrateCity.up({ mongoose, dryRun: true });
  expect(dryRun.matchedCount).toBe(1);
  expect(await posts.countDocuments({ city: "Rabat" })).toBe(0);

  const first = await migrateCity.up({ mongoose, dryRun: false });
  expect(first.modifiedCount).toBe(1);
  expect(await posts.countDocuments({})).toBe(4);
  expect(await posts.findOne({ name: "Rabat", city: "Rabat" })).toBeTruthy();
  expect(await posts.findOne({ name: "Casa", city: "Existing city" })).toBeTruthy();

  const second = await migrateCity.up({ mongoose, dryRun: false });
  expect(second.modifiedCount).toBe(0);
});
