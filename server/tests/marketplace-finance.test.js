const request = require("supertest");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  registerAndLogin,
  createPost,
} = require("./graphql/helpers");

jest.setTimeout(30000);

describe("Task 7: Commission, seller payouts, admin refunds, invoices & licence terms", () => {
  let app;
  let mongoServer;
  let mongoose;

  beforeAll(async () => {
    ({ app, mongoServer } = await createTestApp());
    mongoose = require("mongoose");
  });

  afterEach(clearDatabase);

  afterAll(async () => {
    await closeTestApp(mongoServer);
  });

  test("calculates commission and seller net payout in minor units, issues invoice, and revokes download on admin refund", async () => {
    const seller = await registerAndLogin(app, "finance-seller");
    const buyer = await registerAndLogin(app, "finance-buyer");
    const stranger = await registerAndLogin(app, "finance-stranger");
    const admin = await registerAndLogin(app, "finance-admin");

    await mongoose.connection.collection("admins").updateOne(
      { _id: new mongoose.Types.ObjectId(admin.userId) },
      { $set: { role: "admin" } }
    );

    const post = await createPost(app, seller.token, {
      title: "Sahara Starlight",
      city: "Merzouga",
      price: 200,
      currency: "MAD",
      isForSale: true,
      licenseType: "commercial",
    });

    const checkout = await request(app)
      .post("/marketplace/checkout")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId: post._id })
      .expect(201);
    const { orderId } = checkout.body;

    // Complete payment
    await request(app)
      .post(`/marketplace/checkout/${orderId}/pay`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);

    // 200 MAD = 20000 minor units; 15% default commission = 3000; seller net = 17000
    const sales = await request(app)
      .get("/marketplace/sales/mine")
      .set("Authorization", `Bearer ${seller.token}`)
      .expect(200);
    expect(sales.body[0]).toMatchObject({
      amountMinor: 20000,
      platformCommissionMinor: 3000,
      sellerNetMinor: 17000,
      payoutStatus: "eligible",
    });

    // Invoice accessible to buyer & seller, blocked for stranger
    const invoiceRes = await request(app)
      .get(`/marketplace/orders/${orderId}/invoice`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);
    expect(invoiceRes.body).toMatchObject({
      orderId,
      grossAmountMinor: 20000,
      platformCommissionMinor: 3000,
      sellerNetMinor: 17000,
      currency: "MAD",
      licenceType: "commercial",
      licenceStatus: "active",
    });
    expect(invoiceRes.body.invoiceNumber).toMatch(/^SG-INV-/);
    expect(invoiceRes.body.licenceTerms).toContain("commercial");

    await request(app)
      .get(`/marketplace/orders/${orderId}/invoice`)
      .set("Authorization", `Bearer ${stranger.token}`)
      .expect(403);

    // Non-admin cannot refund
    await request(app)
      .post(`/marketplace/orders/${orderId}/refund`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(403);

    // Admin refunds order -> payout reversed, LicenceGrant revoked, download immediately blocked
    const refundRes = await request(app)
      .post(`/marketplace/orders/${orderId}/refund`)
      .set("Authorization", `Bearer ${admin.token}`)
      .expect(200);
    expect(refundRes.body).toMatchObject({
      orderId,
      status: "REFUNDED",
      payoutStatus: "reversed",
    });

    await request(app)
      .get(`/marketplace/download/${post._id}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(403);
  });
});
