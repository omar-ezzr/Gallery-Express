const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const request = require("supertest");
const logger = require("../src/shared/logging/logger");
const { publicPreviewDir, privateOriginalsDir } = require("../src/config/storage");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  graphQL,
  registerAndLogin,
} = require("./graphql/helpers");

jest.setTimeout(30000);

describe("Task 10: Launch Gate — Health checks, log redaction & Commercial E2E loop", () => {
  let app;
  let mongoServer;
  let mongoose;
  const createdFiles = [];

  beforeAll(async () => {
    ({ app, mongoServer } = await createTestApp());
    mongoose = require("mongoose");
  });

  afterEach(async () => {
    while (createdFiles.length) {
      await fs.promises.rm(createdFiles.pop(), { force: true });
    }
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestApp(mongoServer);
  });

  test("health endpoints (/health, /health/live, /health/ready) and structured log redaction work", async () => {
    const health = await request(app).get("/health").expect(200);
    expect(health.body).toEqual({ status: "ok" });
    expect(health.headers["x-request-id"]).toBeTruthy();

    const live = await request(app).get("/health/live").expect(200);
    expect(live.body.status).toBe("live");
    expect(typeof live.body.uptimeSeconds).toBe("number");

    const ready = await request(app).get("/health/ready").expect(200);
    expect(ready.body).toEqual({
      status: "ready",
      checks: {
        database: "ok",
        storage: "ok",
      },
    });

    const redacted = logger.redactValue({
      requestId: "req-1",
      authorization: "Bearer super-secret-jwt",
      password: "my-password",
      nested: { stripeSecretKey: "sk_live_123", safe: "visible" },
    });
    expect(redacted).toEqual({
      requestId: "req-1",
      authorization: "[REDACTED]",
      password: "[REDACTED]",
      nested: { stripeSecretKey: "[REDACTED]", safe: "visible" },
    });
  });

  test("E2E commercial loop: photographer uploads -> unpaid blocked -> checkout + verified webhook -> buyer downloads original", async () => {
    const photographer = await registerAndLogin(app, "e2e-photographer");
    const buyer = await registerAndLogin(app, "e2e-buyer");
    const stranger = await registerAndLogin(app, "e2e-stranger");

    const originalPng = await sharp({
      create: {
        width: 1600,
        height: 1000,
        channels: 3,
        background: { r: 24, g: 82, b: 140 },
      },
    })
      .png()
      .toBuffer();

    // 1. Photographer uploads a high-resolution photo for sale (150 MAD)
    const uploadRes = await request(app)
      .post("/createPost")
      .set("Authorization", `Bearer ${photographer.token}`)
      .field("title", "Chefchaouen Morning")
      .field("city", "Chefchaouen")
      .field("name", "Chefchaouen")
      .field("description", "Golden sunrise over blue streets")
      .field("category", "Travel")
      .field("isForSale", "true")
      .field("price", "150")
      .field("currency", "MAD")
      .field("licenseType", "commercial")
      .attach("articleImage", originalPng, { filename: "chefchaouen.png", contentType: "image/png" })
      .expect(201);

    const postId = uploadRes.body._id;
    expect(uploadRes.body.originalFilePath).toBeUndefined();

    const dbPost = await mongoose.connection.collection("posts").findOne({
      _id: new mongoose.Types.ObjectId(postId),
    });
    createdFiles.push(
      path.join(publicPreviewDir, path.basename(dbPost.previewImagePath)),
      path.join(privateOriginalsDir, path.basename(dbPost.originalFilePath))
    );

    // 2. Public GraphQL feed exposes previewUrl only, never originalFilePath
    const feedRes = await graphQL(app, `
      query { feed(input: { first: 5 }) { edges { node { id previewUrl } } } }
    `).expect(200);
    expect(JSON.stringify(feedRes.body)).not.toContain("originalFilePath");
    expect(feedRes.body.data.feed.edges[0].node.previewUrl).toBe(dbPost.previewImagePath);

    // 3. Unauthenticated and unpaid users are blocked from original download
    await request(app).get(`/marketplace/download/${postId}`).expect(401);
    await request(app)
      .get(`/marketplace/download/${postId}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(403);

    // 4. Buyer starts checkout -> PENDING order created (15000 centimes)
    const checkoutRes = await request(app)
      .post("/marketplace/checkout")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId })
      .expect(201);
    expect(checkoutRes.body).toMatchObject({
      amountCentimes: 15000,
      currency: "MAD",
    });
    const { orderId } = checkoutRes.body;

    // Still blocked before payment webhook completes
    await request(app)
      .get(`/marketplace/download/${postId}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(403);

    // 5. Verified provider webhook completes payment & grants LicenceGrant
    const { getPaymentGateway } = require("../src/modules/marketplace");
    const stripeGateway = getPaymentGateway("stripe");
    const webhookEvent = {
      id: "evt_e2e_launch_001",
      type: "checkout.session.completed",
      data: { object: { client_reference_id: orderId, metadata: { orderId, postId } } },
    };
    const rawBody = JSON.stringify(webhookEvent);
    const sig = stripeGateway.signRawPayload(rawBody);

    const webhookRes = await request(app)
      .post("/api/webhooks/payments/stripe")
      .set("Content-Type", "application/json")
      .set("stripe-signature", sig)
      .send(rawBody)
      .expect(200);
    expect(webhookRes.body.status).toBe("PAID");

    // 6. Buyer downloads exact untouched original bytes
    const downloadRes = await request(app)
      .get(`/marketplace/download/${postId}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => cb(null, Buffer.concat(chunks)));
      })
      .expect(200);
    expect(downloadRes.headers["cache-control"]).toBe("private, no-store");
    expect(downloadRes.body.equals(originalPng)).toBe(true);

    // 7. Invoice is available with commission/net split and licence terms
    const invoiceRes = await request(app)
      .get(`/marketplace/orders/${orderId}/invoice`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);
    expect(invoiceRes.body).toMatchObject({
      orderId,
      grossAmountMinor: 15000,
      platformCommissionMinor: 2250,
      sellerNetMinor: 12750,
      licenceStatus: "active",
    });

    // 8. Unauthorized stranger remains blocked
    await request(app)
      .get(`/marketplace/download/${postId}`)
      .set("Authorization", `Bearer ${stranger.token}`)
      .expect(403);
  });
});
