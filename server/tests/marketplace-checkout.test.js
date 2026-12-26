const request = require("supertest");
const MockPaymentGateway = require("../src/modules/marketplace/infrastructure/payment/MockPaymentGateway");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  registerAndLogin,
  createPost,
} = require("./graphql/helpers");

jest.setTimeout(30000);

describe("MockPaymentGateway unit tests", () => {
  test("creates mock checkout session and verifies HMAC webhook signatures", async () => {
    const gateway = new MockPaymentGateway({ webhookSecret: "unit-test-secret" });
    const session = await gateway.createCheckoutSession({
      orderId: "507f1f77bcf86cd799439011",
      amountCentimes: 15000,
      currency: "MAD",
    });

    expect(session).toEqual({
      provider: "mock",
      sessionId: "mock_sess_507f1f77bcf86cd799439011",
      checkoutUrl: "/checkout/507f1f77bcf86cd799439011",
      amountCentimes: 15000,
      currency: "MAD",
    });

    const payload = { orderId: "507f1f77bcf86cd799439011", eventType: "payment.succeeded" };
    const validSig = gateway.signPayload(payload);

    expect(gateway.verifyWebhookSignature({ payload, signature: validSig })).toEqual({
      valid: true,
      event: payload,
    });
    expect(gateway.verifyWebhookSignature({ payload, signature: "bad-signature" })).toEqual({
      valid: false,
      event: null,
    });
    expect(gateway.verifyWebhookSignature({ payload, signature: "" })).toEqual({
      valid: false,
      event: null,
    });
  });
});

describe("Marketplace checkout, order summary, and webhook payment flow", () => {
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

  test("checkout creates PENDING order in centimes without unlocking download, then mock payment unlocks download idempotently", async () => {
    const seller = await registerAndLogin(app, "checkout-seller");
    const buyer = await registerAndLogin(app, "checkout-buyer");
    const stranger = await registerAndLogin(app, "checkout-stranger");

    const post = await createPost(app, seller.token, {
      title: "Essaouira Harbor",
      city: "Essaouira",
      price: 150,
      currency: "MAD",
      isForSale: true,
    });
    const postId = post._id;

    // Auth required
    await request(app).post("/marketplace/checkout").send({ postId }).expect(401);

    // Seller cannot buy own post
    await request(app)
      .post("/marketplace/checkout")
      .set("Authorization", `Bearer ${seller.token}`)
      .send({ postId })
      .expect(400);

    // Buyer creates checkout session -> 150.00 MAD = 15000 centimes
    const checkoutRes = await request(app)
      .post("/marketplace/checkout")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId })
      .expect(201);

    expect(checkoutRes.body).toEqual({
      orderId: expect.any(String),
      amountCentimes: 15000,
      currency: "MAD",
      checkoutUrl: `/checkout/${checkoutRes.body.orderId}`,
    });

    const { orderId } = checkoutRes.body;

    // Order is stored in MongoDB in integer centimes and PENDING status
    const dbOrder = await mongoose.connection.collection("orders").findOne({
      _id: new mongoose.Types.ObjectId(orderId),
    });
    expect(dbOrder.amountMinor).toBe(15000);
    expect(dbOrder.currency).toBe("MAD");
    expect(dbOrder.status).toBe("pending");

    // Buyer can view order summary; stranger cannot
    const summaryPending = await request(app)
      .get(`/marketplace/orders/${orderId}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);
    expect(summaryPending.body).toMatchObject({
      orderId,
      postId,
      status: "PENDING",
      amountCentimes: 15000,
      currency: "MAD",
      post: {
        id: postId,
        title: "Essaouira Harbor",
        city: "Essaouira",
      },
    });
    expect(JSON.stringify(summaryPending.body)).not.toContain("originalFilePath");

    await request(app)
      .get(`/marketplace/orders/${orderId}`)
      .set("Authorization", `Bearer ${stranger.token}`)
      .expect(403);

    // Download is STILL blocked while order is PENDING
    await request(app)
      .get(`/marketplace/download/${postId}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(403);
    expect(await mongoose.connection.collection("licence_grants").countDocuments()).toBe(0);

    // Stranger cannot pay someone else's order
    await request(app)
      .post(`/marketplace/checkout/${orderId}/pay`)
      .set("Authorization", `Bearer ${stranger.token}`)
      .expect(403);

    // Buyer completes mock payment -> order transitions to PAID and LicenceGrant is issued
    const payFirst = await request(app)
      .post(`/marketplace/checkout/${orderId}/pay`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);

    expect(payFirst.body).toMatchObject({
      orderId,
      postId,
      status: "PAID",
      amountCentimes: 15000,
      currency: "MAD",
      alreadyPaid: false,
    });
    expect(payFirst.body.licenceGrantId).toBeTruthy();

    // Order summary now reports PAID
    const summaryPaid = await request(app)
      .get(`/marketplace/orders/${orderId}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);
    expect(summaryPaid.body.status).toBe("PAID");

    // Original download is now unlocked
    await request(app)
      .get(`/marketplace/download/${postId}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);

    // Duplicate confirmation is idempotent and does NOT create a second LicenceGrant
    const paySecond = await request(app)
      .post(`/marketplace/checkout/${orderId}/pay`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);

    expect(paySecond.body.alreadyPaid).toBe(true);
    expect(paySecond.body.licenceGrantId).toBe(payFirst.body.licenceGrantId);
    expect(await mongoose.connection.collection("licence_grants").countDocuments()).toBe(1);

    // Cannot create a new checkout session for an already-purchased photo
    await request(app)
      .post("/marketplace/checkout")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId })
      .expect(409);
  });

  test("payment webhook verifies signature, unlocks download, and is idempotent on replay", async () => {
    const seller = await registerAndLogin(app, "webhook-seller");
    const buyer = await registerAndLogin(app, "webhook-buyer");
    const post = await createPost(app, seller.token, {
      title: "Merzouga Dunes",
      city: "Merzouga",
      price: 225,
      currency: "MAD",
      isForSale: true,
    });

    const checkout = await request(app)
      .post("/marketplace/checkout")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId: post._id })
      .expect(201);

    const { orderId } = checkout.body;
    const webhookPayload = { orderId, eventType: "payment.succeeded" };

    // Missing or invalid signature is rejected -> order stays PENDING, download blocked
    await request(app)
      .post("/marketplace/webhooks/payment")
      .send(webhookPayload)
      .expect(401);

    await request(app)
      .post("/marketplace/webhooks/payment")
      .set("x-payment-signature", "invalid-sig")
      .send(webhookPayload)
      .expect(401);

    await request(app)
      .get(`/marketplace/download/${post._id}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(403);

    // Valid signature transitions order to PAID and grants licence
    const { paymentGateway } = require("../src/modules/marketplace");
    const signature = paymentGateway.signPayload(webhookPayload);

    const firstWebhook = await request(app)
      .post("/marketplace/webhooks/payment")
      .set("x-payment-signature", signature)
      .send(webhookPayload)
      .expect(200);

    expect(firstWebhook.body).toMatchObject({
      received: true,
      orderId,
      postId: post._id,
      status: "PAID",
      amountCentimes: 22500,
      currency: "MAD",
      alreadyPaid: false,
    });

    await request(app)
      .get(`/marketplace/download/${post._id}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);

    // Replayed webhook is idempotent and does not duplicate LicenceGrant
    const replayWebhook = await request(app)
      .post("/marketplace/webhooks/payment")
      .set("x-payment-signature", signature)
      .send(webhookPayload)
      .expect(200);

    expect(replayWebhook.body.alreadyPaid).toBe(true);
    expect(replayWebhook.body.licenceGrantId).toBe(firstWebhook.body.licenceGrantId);
    expect(await mongoose.connection.collection("licence_grants").countDocuments()).toBe(1);
  });
});
