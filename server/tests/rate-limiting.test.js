const express = require("express");
const request = require("supertest");
const jwt = require("jsonwebtoken");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
} = require("./graphql/helpers");

jest.setTimeout(30000);

describe("Tiered Express rate limiting", () => {
  let app;
  let mongoServer;
  const originalRateLimitEnabled = process.env.RATE_LIMIT_ENABLED;

  beforeAll(async () => {
    process.env.RATE_LIMIT_ENABLED = "true";
    ({ app, mongoServer } = await createTestApp());
  });

  afterEach(clearDatabase);

  afterAll(async () => {
    if (originalRateLimitEnabled === undefined) {
      delete process.env.RATE_LIMIT_ENABLED;
    } else {
      process.env.RATE_LIMIT_ENABLED = originalRateLimitEnabled;
    }
    await closeTestApp(mongoServer);
  });

  test("configures trust proxy to 1 on the Express app", () => {
    expect(app.get("trust proxy")).toBe(1);
  });

  test("returns 429 with standard JSON error shape (no stack trace) when auth limit is exceeded and does not block /health", async () => {
    for (let i = 0; i < 10; i += 1) {
      const response = await request(app)
        .post("/login")
        .set("x-request-id", `req-${i}`)
        .send({ username: "nobody", password: "wrongpassword" });
      expect(response.status).toBe(401);
    }

    const blocked = await request(app)
      .post("/login")
      .set("x-request-id", "req-blocked")
      .send({ username: "nobody", password: "wrongpassword" })
      .expect(429);

    expect(blocked.body).toEqual({
      success: false,
      message: expect.any(String),
      code: "RATE_LIMIT_EXCEEDED",
      error: {
        code: "RATE_LIMIT_EXCEEDED",
        message: expect.any(String),
        details: null,
        requestId: "req-blocked",
      },
    });
    expect(blocked.body.stack).toBeUndefined();

    for (let i = 0; i < 15; i += 1) {
      await request(app)
        .get("/health")
        .expect(200)
        .expect(({ body }) => {
          expect(body).toEqual({ status: "ok" });
        });
    }
  });

  test("excludes /health, /health/live, /health/ready, and /metrics even behind a strict limiter", async () => {
    const { createRateLimiter } = require("../src/shared/middleware/rateLimiters");
    const miniApp = express();
    miniApp.set("trust proxy", 1);
    miniApp.use(createRateLimiter({
      windowMs: 60 * 1000,
      limit: 1,
      enabled: true,
      useRedis: false,
    }));

    miniApp.get("/health", (_req, res) => res.json({ status: "ok" }));
    miniApp.get("/health/live", (_req, res) => res.json({ status: "live" }));
    miniApp.get("/health/ready", (_req, res) => res.json({ status: "ready" }));
    miniApp.get("/metrics", (_req, res) => res.json({ ok: true }));
    miniApp.get("/limited", (_req, res) => res.json({ ok: true }));

    for (const path of ["/health", "/health/live", "/health/ready", "/metrics"]) {
      await request(miniApp).get(path).expect(200);
      await request(miniApp).get(path).expect(200);
      await request(miniApp).get(path).expect(200);
    }

    await request(miniApp).get("/limited").expect(200);
    const blocked = await request(miniApp).get("/limited").expect(429);
    expect(blocked.body.code).toBe("RATE_LIMIT_EXCEEDED");
    expect(blocked.body.stack).toBeUndefined();
  });

  test("keys userOrIp limiters by authenticated user ID with IP fallback", async () => {
    const { createRateLimiter } = require("../src/shared/middleware/rateLimiters");
    const miniApp = express();
    miniApp.set("trust proxy", 1);
    miniApp.use(createRateLimiter({
      windowMs: 60 * 1000,
      limit: 2,
      keyBy: "userOrIp",
      enabled: true,
      useRedis: false,
    }));
    miniApp.post("/action", (_req, res) => res.json({ ok: true }));

    const makeToken = (userId) => jwt.sign({ id: userId }, process.env.SECRET, {
      expiresIn: "5m",
      issuer: "sanpgallery-api",
      audience: "sanpgallery-client",
      subject: userId,
    });

    const tokenA = makeToken("507f1f77bcf86cd799439011");
    const tokenB = makeToken("507f1f77bcf86cd799439012");

    await request(miniApp).post("/action").set("Authorization", `Bearer ${tokenA}`).expect(200);
    await request(miniApp).post("/action").set("Authorization", `Bearer ${tokenA}`).expect(200);
    await request(miniApp).post("/action").set("Authorization", `Bearer ${tokenA}`).expect(429);

    // Different authenticated user gets an independent bucket
    await request(miniApp).post("/action").set("Authorization", `Bearer ${tokenB}`).expect(200);
    await request(miniApp).post("/action").set("Authorization", `Bearer ${tokenB}`).expect(200);
    await request(miniApp).post("/action").set("Authorization", `Bearer ${tokenB}`).expect(429);

    // Unauthenticated requests fall back to IP bucket
    await request(miniApp).post("/action").expect(200);
    await request(miniApp).post("/action").expect(200);
    await request(miniApp).post("/action").expect(429);
  });
});
