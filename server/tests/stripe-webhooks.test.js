const request = require("supertest");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  registerAndLogin,
  createPost,
} = require("./graphql/helpers");

jest.setTimeout(30000);

describe("Task 6: Provider payment webhooks (/api/webhooks/payments/:provider), raw-body signature & state transitions", () => {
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

  function signStripeBody(payload) {
    const { getPaymentGateway } = require("../src/modules/marketplace");
    const stripeGateway = getPaymentGateway("stripe");
    const rawBody = JSON.stringify(payload);
    const signature = stripeGateway.signRawPayload(rawBody);
    return { rawBody, signature };
  }

  test("rejects invalid Stripe-Signature and processes checkout.session.completed idempotently", async () => {
    const seller = await registerAndLogin(app, "stripe-seller");
    const buyer = await registerAndLogin(app, "stripe-buyer");
    const post = await createPost(app, seller.token, { price: 180, currency: "MAD", isForSale: true });

    const checkout = await request(app)
      .post("/marketplace/checkout")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId: post._id })
      .expect(201);
    const { orderId } = checkout.body;

    const event = {
      id: "evt_completed_001",
      type: "checkout.session.completed",
      data: {
        object: {
          client_reference_id: orderId,
          metadata: { orderId, postId: post._id },
        },
      },
    };
    const { rawBody, signature } = signStripeBody(event);

    // Invalid signature rejected with 401
    await request(app)
      .post("/api/webhooks/payments/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", "t=12345,v1=deadbeef")
      .send(rawBody)
      .expect(401);

    // Valid raw-body signature transitions order to licence_granted and unlocks download
    const ok = await request(app)
      .post("/api/webhooks/payments/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", signature)
      .send(rawBody)
      .expect(200);
    expect(ok.body).toMatchObject({
      received: true,
      alreadyProcessed: false,
      orderId,
      status: "PAID",
    });

    const dbOrder = await mongoose.connection.collection("orders").findOne({
      _id: new mongoose.Types.ObjectId(orderId),
    });
    expect(dbOrder.status).toBe("licence_granted");
    expect(await mongoose.connection.collection("licence_grants").countDocuments({ status: "active" })).toBe(1);

    await request(app)
      .get(`/marketplace/download/${post._id}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);

    // Replaying exact same event ID is idempotent
    const replay = await request(app)
      .post("/api/webhooks/payments/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", signature)
      .send(rawBody)
      .expect(200);
    expect(replay.body.alreadyProcessed).toBe(true);
    expect(await mongoose.connection.collection("licence_grants").countDocuments()).toBe(1);

    // Refund webhook transitions order to refunded, revokes LicenceGrant, and immediately blocks downloads
    const refundEvent = {
      id: "evt_refund_001",
      type: "charge.refunded",
      data: { object: { metadata: { orderId } } },
    };
    const refundSigned = signStripeBody(refundEvent);
    const refundRes = await request(app)
      .post("/api/webhooks/payments/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", refundSigned.signature)
      .send(refundSigned.rawBody)
      .expect(200);
    expect(refundRes.body.status).toBe("REFUNDED");

    await request(app)
      .get(`/marketplace/download/${post._id}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(403);
  });

  test("handles payment_intent.payment_failed and checkout.session.expired without granting download access", async () => {
    const seller = await registerAndLogin(app, "fail-seller");
    const buyer = await registerAndLogin(app, "fail-buyer");
    const post = await createPost(app, seller.token, { price: 90, currency: "MAD", isForSale: true });

    const checkout1 = await request(app)
      .post("/marketplace/checkout")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId: post._id })
      .expect(201);

    const failEvent = {
      id: "evt_failed_001",
      type: "payment_intent.payment_failed",
      data: { object: { metadata: { orderId: checkout1.body.orderId } } },
    };
    const failSigned = signStripeBody(failEvent);
    const failRes = await request(app)
      .post("/api/webhooks/payments/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", failSigned.signature)
      .send(failSigned.rawBody)
      .expect(200);
    expect(failRes.body.status).toBe("FAILED");

    const checkout2 = await request(app)
      .post("/marketplace/checkout")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId: post._id })
      .expect(201);

    const expiredEvent = {
      id: "evt_expired_001",
      type: "checkout.session.expired",
      data: { object: { metadata: { orderId: checkout2.body.orderId } } },
    };
    const expiredSigned = signStripeBody(expiredEvent);
    const expiredRes = await request(app)
      .post("/api/webhooks/payments/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", expiredSigned.signature)
      .send(expiredSigned.rawBody)
      .expect(200);
    expect(expiredRes.body.status).toBe("CANCELLED");

    await request(app)
      .get(`/marketplace/download/${post._id}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(403);
    expect(await mongoose.connection.collection("licence_grants").countDocuments()).toBe(0);
  });
});
