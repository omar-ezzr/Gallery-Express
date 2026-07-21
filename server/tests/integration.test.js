const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");

let app;
let mongoServer;

const pngBuffer = Buffer.from("89504e470d0a1a0a", "hex");

jest.setTimeout(30000);

async function registerAndLogin(username) {
  await request(app)
    .post("/register")
    .send({ username, password: "password123" })
    .expect(201);

  const response = await request(app)
    .post("/login")
    .send({ username, password: "password123" })
    .expect(200);

  return response.body;
}

async function createPost(token, overrides = {}) {
  const response = await request(app)
    .post("/createPost")
    .set("Authorization", `Bearer ${token}`)
    .field("name", overrides.name || "Rabat")
    .field("description", overrides.description || "A valid travel image")
    .field("isForSale", String(overrides.isForSale ?? true))
    .field("price", String(overrides.price ?? 50))
    .field("currency", overrides.currency || "MAD")
    .field("licenseType", overrides.licenseType || "personal")
    .attach("articleImage", pngBuffer, { filename: "photo.png", contentType: "image/png" });

  return response;
}

beforeAll(async () => {
  process.env.NODE_ENV = "test";
  process.env.SECRET = "test_secret_value";
  process.env.PORT = "3001";
  process.env.CLIENT_ORIGIN = "http://localhost:3000";

  mongoServer = await MongoMemoryServer.create({
    instance: {
      ip: "127.0.0.1",
    },
  });
  process.env.MONGO_URL = mongoServer.getUri();

  app = require("../src/app")();
  await mongoose.connect(process.env.MONGO_URL);
});

afterEach(async () => {
  if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
    await mongoose.connection.db.dropDatabase();
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe("authentication", () => {
  test("registration, duplicate username, invalid registration, and login behavior", async () => {
    await request(app).post("/register").send({ username: "Owner", password: "password123" }).expect(201);

    await request(app)
      .post("/register")
      .send({ username: "owner", password: "password123" })
      .expect(409);

    await request(app).post("/register").send({ username: "", password: "123" }).expect(400);

    const login = await request(app)
      .post("/login")
      .send({ username: "owner", password: "password123" })
      .expect(200);

    expect(login.body.token).toBeTruthy();
    expect(login.body.adminID).toBeTruthy();
    expect(login.body.userId).toBe(login.body.adminID);

    await request(app).post("/login").send({ username: "owner", password: "wrongpass" }).expect(401);
    await request(app).post("/login").send({ username: "missing", password: "password123" }).expect(401);
  });

  test("protected routes reject missing and invalid tokens", async () => {
    await request(app).get("/boards/mine").expect(401);
    await request(app).get("/boards/mine").set("Authorization", "Bearer invalid").expect(401);
  });
});

describe("posts", () => {
  test("public feed and detail never expose originalFilePath", async () => {
    const owner = await registerAndLogin("owner");
    const created = await createPost(owner.token);
    expect(created.status).toBe(201);
    expect(created.body.userID).toBe(owner.userId);
    expect(created.body.originalFilePath).toBeUndefined();

    const feed = await request(app).get("/posts").expect(200);
    expect(feed.body.posts).toHaveLength(1);
    expect(feed.body.posts[0].originalFilePath).toBeUndefined();

    const legacyFeed = await request(app).get("/Posts").expect(200);
    expect(legacyFeed.body[0]?.originalFilePath).toBeUndefined();

    const detail = await request(app).get(`/posts/${created.body._id}`).expect(200);
    expect(detail.body.originalFilePath).toBeUndefined();
  });

  test("create post validates auth, upload type, missing file, and price", async () => {
    await request(app).post("/createPost").expect(401);

    const owner = await registerAndLogin("owner");

    await request(app)
      .post("/createPost")
      .set("Authorization", `Bearer ${owner.token}`)
      .field("name", "Rabat")
      .field("description", "No file")
      .expect(400);

    await request(app)
      .post("/createPost")
      .set("Authorization", `Bearer ${owner.token}`)
      .field("name", "Rabat")
      .field("description", "Bad file")
      .attach("articleImage", Buffer.from("text"), { filename: "file.txt", contentType: "text/plain" })
      .expect(400);

    await request(app)
      .post("/createPost")
      .set("Authorization", `Bearer ${owner.token}`)
      .field("name", "Rabat")
      .field("description", "Bad price")
      .field("isForSale", "true")
      .field("price", "-1")
      .attach("articleImage", pngBuffer, { filename: "photo.png", contentType: "image/png" })
      .expect(400);
  });

  test("invalid ids, missing posts, and reaction decrements are safe", async () => {
    await request(app).get("/posts/not-an-id").expect(400);
    await request(app).get(`/posts/${new mongoose.Types.ObjectId()}`).expect(404);

    const owner = await registerAndLogin("owner");
    const created = await createPost(owner.token, { isForSale: false, price: 0 });

    const likeDecrement = await request(app).put(`/updateLIKEDecr/${created.body._id}`).expect(200);
    expect(likeDecrement.body.LIKE).toBe(0);

    const heartDecrement = await request(app).put(`/updateHeartDecr/${created.body._id}`).expect(200);
    expect(heartDecrement.body.Heart).toBe(0);
  });
});

describe("boards", () => {
  test("owner can use board, another user cannot, duplicate save is explicit, and removal is authorized", async () => {
    const owner = await registerAndLogin("owner");
    const other = await registerAndLogin("other");
    const post = await createPost(owner.token, { isForSale: false, price: 0 });

    const board = await request(app)
      .post("/boards")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ title: "Favorites", visibility: "private" })
      .expect(201);

    await request(app)
      .get(`/boards/${board.body._id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);

    await request(app)
      .get(`/boards/${board.body._id}`)
      .set("Authorization", `Bearer ${other.token}`)
      .expect(403);

    await request(app)
      .post(`/boards/${board.body._id}/save/${post.body._id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(201);

    const duplicate = await request(app)
      .post(`/boards/${board.body._id}/save/${post.body._id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
    expect(duplicate.body.alreadySaved).toBe(true);

    await request(app)
      .delete(`/boards/${board.body._id}/save/${post.body._id}`)
      .set("Authorization", `Bearer ${other.token}`)
      .expect(403);

    await request(app)
      .delete(`/boards/${board.body._id}/save/${post.body._id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
  });
});

describe("purchases", () => {
  test("purchase, sales, histories, and download authorization use server-side identity and amount", async () => {
    const owner = await registerAndLogin("owner");
    const buyer = await registerAndLogin("buyer");
    const other = await registerAndLogin("other");
    const post = await createPost(owner.token, { price: 75, isForSale: true });

    await request(app)
      .post("/marketplace/purchases/manual")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ postId: post.body._id })
      .expect(400);

    const purchase = await request(app)
      .post("/marketplace/purchases/manual")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId: post.body._id, amount: 1, sellerId: other.userId })
      .expect(201);

    expect(purchase.body.amount).toBe(75);
    expect(purchase.body.sellerId).toBe(owner.userId);
    expect(purchase.body.buyerId).toBe(buyer.userId);

    const buyerHistory = await request(app)
      .get("/marketplace/purchases/mine")
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);
    expect(buyerHistory.body).toHaveLength(1);
    expect(JSON.stringify(buyerHistory.body)).not.toContain("originalFilePath");

    const otherHistory = await request(app)
      .get("/marketplace/purchases/mine")
      .set("Authorization", `Bearer ${other.token}`)
      .expect(200);
    expect(otherHistory.body).toHaveLength(0);

    const sales = await request(app)
      .get("/marketplace/sales/mine")
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
    expect(sales.body).toHaveLength(1);

    await request(app)
      .get(`/marketplace/download/${post.body._id}`)
      .set("Authorization", `Bearer ${other.token}`)
      .expect(403);

    await request(app)
      .get(`/marketplace/download/${post.body._id}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .expect(200);

    await request(app)
      .get(`/marketplace/download/${post.body._id}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
  });

  test("unavailable posts cannot be purchased", async () => {
    const owner = await registerAndLogin("owner");
    const buyer = await registerAndLogin("buyer");
    const post = await createPost(owner.token, { isForSale: false, price: 0 });

    await request(app)
      .post("/marketplace/purchases/manual")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId: post.body._id })
      .expect(400);
  });
});
