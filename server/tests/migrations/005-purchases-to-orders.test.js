const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const migratePurchases = require("../../scripts/migrations/005-migrate-purchases-to-orders");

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

test("005 migrates verified purchases, flags manual records for review, and is idempotent", async () => {
  const purchases = mongoose.connection.collection("purchases");
  const buyerId = new mongoose.Types.ObjectId();
  const sellerId = new mongoose.Types.ObjectId();
  const postId = new mongoose.Types.ObjectId();
  const manualPurchaseId = new mongoose.Types.ObjectId();
  const verifiedPurchaseId = new mongoose.Types.ObjectId();
  await purchases.insertMany([
    {
      _id: manualPurchaseId,
      buyerId: buyerId.toString(),
      sellerId: sellerId.toString(),
      postId: postId.toString(),
      amount: 100,
      currency: "MAD",
      status: "completed",
      paymentProvider: "manual",
      licenseType: "personal",
    },
    {
      _id: verifiedPurchaseId,
      buyerId,
      sellerId,
      postId,
      amount: 200,
      currency: "MAD",
      status: "completed",
      paymentProvider: "stripe",
      paymentReference: "pi_verified",
      licenseType: "commercial",
    },
    {
      buyerId: "bad",
      sellerId,
      postId,
      amount: 50,
      status: "completed",
      paymentProvider: "stripe",
    },
  ]);

  const dryRun = await migratePurchases.up({ mongoose, dryRun: true });
  expect(dryRun.modifiedCount).toBe(0);

  const first = await migratePurchases.up({ mongoose, dryRun: false });
  expect(first.invalidReferences).toHaveLength(1);
  expect(first.manualReview.map((item) => item.purchaseId)).toContain(manualPurchaseId.toString());

  const orders = mongoose.connection.collection("orders");
  const grants = mongoose.connection.collection("licence_grants");
  expect(await orders.countDocuments({ legacyPurchaseId: manualPurchaseId, status: "requires_review" })).toBe(1);
  expect(await grants.countDocuments({})).toBe(1);
  expect(await grants.countDocuments({ licenceType: "commercial" })).toBe(1);

  const second = await migratePurchases.up({ mongoose, dryRun: false });
  expect(second.modifiedCount).toBe(0);
  expect(await orders.countDocuments({})).toBe(2);
  expect(await grants.countDocuments({})).toBe(1);
});
