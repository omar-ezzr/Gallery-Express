const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
const jwt = require("jsonwebtoken");

let app;
let mongoServer;

const pngBuffer = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAFElEQVQYlWNwaDiABzGMSjdgCRYApnyWAXPMulQAAAAASUVORK5CYII=",
  "base64"
);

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
    .field("title", overrides.title || "Rabat blue hour")
    .field("city", overrides.city || overrides.name || "Rabat")
    .field("name", overrides.name || overrides.city || "Rabat")
    .field("description", overrides.description || "A valid travel image")
    .field("category", overrides.category || "Travel")
    .field("tags", overrides.tags || "sunset,morocco")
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
  process.env.ENABLE_MANUAL_PURCHASES = "true";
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
    const decoded = jwt.verify(login.body.token, process.env.SECRET, {
      issuer: "sanpgallery-api",
      audience: "sanpgallery-client",
    });
    expect(decoded.sub).toBe(login.body.userId);
    expect(decoded.exp).toBeTruthy();

    const userDocument = await mongoose.connection.collection("admins").findOne({ username: "owner" });
    expect(userDocument.passwordHash).toBeTruthy();
    expect(userDocument.password).toBeUndefined();

    await request(app).post("/login").send({ username: "owner", password: "wrongpass" }).expect(401);
    await request(app).post("/login").send({ username: "missing", password: "password123" }).expect(401);
  });

  test("protected routes reject missing and invalid tokens", async () => {
    await request(app).get("/boards/mine").expect(401);
    await request(app).get("/boards/mine").set("Authorization", "Bearer invalid").expect(401);
  });
});

describe("posts", () => {
  test("public feed and detail never expose originalFilePath and include safe owner data", async () => {
    const owner = await registerAndLogin("owner");
    await request(app)
      .patch("/users/me/profile")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ displayName: "Owner One", instagramUsername: "@owner.gallery" })
      .expect(200);

    const created = await createPost(owner.token);
    expect(created.status).toBe(201);
    expect(created.body.ownerId).toBe(owner.userId);
    expect(created.body.userID).toBe(owner.userId);
    expect(created.body.originalFilePath).toBeUndefined();
    expect(created.body.owner).toMatchObject({
      _id: owner.userId,
      username: "owner",
      displayName: "Owner One",
      instagramUsername: "owner.gallery",
    });
    expect(JSON.stringify(created.body.owner)).not.toContain("password");
    const persistedPost = await mongoose.connection.collection("posts").findOne({ _id: new mongoose.Types.ObjectId(created.body._id) });
    expect(persistedPost.city).toBe("Rabat");
    expect(persistedPost.ownerId.toString()).toBe(owner.userId);
    expect(persistedPost.name).toBeUndefined();
    expect(persistedPost.userID).toBeUndefined();
    expect(persistedPost.LIKE).toBeUndefined();
    expect(persistedPost.Heart).toBeUndefined();

    const feed = await request(app).get("/posts").expect(200);
    expect(feed.body.posts).toHaveLength(1);
    expect(feed.body.posts[0].originalFilePath).toBeUndefined();
    expect(feed.body.posts[0].owner.username).toBe("owner");

    const detail = await request(app).get(`/posts/${created.body._id}`).expect(200);
    expect(detail.body.originalFilePath).toBeUndefined();
    expect(detail.body.owner.username).toBe("owner");
  });

  test("create post validates auth, upload type, missing file, and price", async () => {
    await request(app).post("/createPost").expect(401);

    const owner = await registerAndLogin("owner");

    await request(app)
      .post("/createPost")
      .set("Authorization", `Bearer ${owner.token}`)
      .field("title", "No file")
      .field("city", "Rabat")
      .field("name", "Rabat")
      .field("description", "No file")
      .field("category", "Travel")
      .expect(400);

    await request(app)
      .post("/createPost")
      .set("Authorization", `Bearer ${owner.token}`)
      .field("title", "Bad file")
      .field("city", "Rabat")
      .field("name", "Rabat")
      .field("description", "Bad file")
      .field("category", "Travel")
      .attach("articleImage", Buffer.from("text"), { filename: "file.txt", contentType: "text/plain" })
      .expect(400);

    await request(app)
      .post("/createPost")
      .set("Authorization", `Bearer ${owner.token}`)
      .field("title", "Bad price")
      .field("city", "Rabat")
      .field("name", "Rabat")
      .field("description", "Bad price")
      .field("category", "Travel")
      .field("isForSale", "true")
      .field("price", "-1")
      .attach("articleImage", pngBuffer, { filename: "photo.png", contentType: "image/png" })
      .expect(400);
  });

  test("posts can be searched by city, category, tag, creator, and invalid pagination is rejected", async () => {
    const owner = await registerAndLogin("creator");
    await createPost(owner.token, {
      title: "Arches at sunset",
      city: "Rabat",
      category: "Architecture",
      tags: "Sunset,#Morocco,arches",
      description: "Architecture near the old city",
    });

    await createPost(owner.token, {
      title: "Food market",
      city: "Casa",
      category: "Food",
      tags: "market,street",
      description: "Food market",
    });

    const byCity = await request(app).get("/posts?city=Rabat").expect(200);
    expect(byCity.body.posts).toHaveLength(1);
    expect(byCity.body.posts[0].city).toBe("Rabat");

    const byCategory = await request(app).get("/posts?category=Architecture").expect(200);
    expect(byCategory.body.posts).toHaveLength(1);

    const byTag = await request(app).get("/posts?tags=morocco").expect(200);
    expect(byTag.body.posts).toHaveLength(1);

    const byCreator = await request(app).get("/posts?creator=creator").expect(200);
    expect(byCreator.body.posts).toHaveLength(2);

    const bySearch = await request(app).get("/posts?search=arches").expect(200);
    expect(bySearch.body.posts).toHaveLength(1);

    await request(app).get("/posts?page=0").expect(400);
    await request(app).get("/posts?limit=500").expect(400);
  });

  test("canonical heart endpoint toggles heart and counters never go negative", async () => {
    const owner = await registerAndLogin("owner");
    const created = await createPost(owner.token, { isForSale: false, price: 0 });
    const postId = created.body._id;

    await request(app).put(`/reactions/${postId}/heart`).expect(401);
    await request(app).put("/reactions/not-an-id/heart").set("Authorization", `Bearer ${owner.token}`).expect(400);
    await request(app).put(`/reactions/${new mongoose.Types.ObjectId()}/heart`).set("Authorization", `Bearer ${owner.token}`).expect(404);

    const addHeart = await request(app).put(`/reactions/${postId}/heart`).set("Authorization", `Bearer ${owner.token}`).expect(200);
    expect(addHeart.body).toMatchObject({ heartCount: 1, reactedByCurrentUser: true });
    expect(addHeart.body.error).toBeUndefined();
    expect(addHeart.body.postId).toBeUndefined();

    const removeHeart = await request(app).put(`/reactions/${postId}/heart`).set("Authorization", `Bearer ${owner.token}`).expect(200);
    expect(removeHeart.body).toMatchObject({ heartCount: 0, reactedByCurrentUser: false });

    const post = await mongoose.connection.collection("posts").findOne({ _id: new mongoose.Types.ObjectId(postId) });
    expect(post.heartCount).toBe(0);
    expect(post.likeCount).toBeUndefined();
    expect(post.reactionCount).toBeUndefined();
  });

  test("different users can heart the same post without duplicate reactions per user", async () => {
    const owner = await registerAndLogin("owner");
    const other = await registerAndLogin("other");
    const created = await createPost(owner.token, { isForSale: false, price: 0 });
    const postId = created.body._id;

    const ownerHeart = await request(app)
      .put(`/reactions/${postId}/heart`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
    expect(ownerHeart.body).toMatchObject({ heartCount: 1, reactedByCurrentUser: true });

    const otherHeart = await request(app)
      .put(`/reactions/${postId}/heart`)
      .set("Authorization", `Bearer ${other.token}`)
      .expect(200);
    expect(otherHeart.body).toMatchObject({ heartCount: 2, reactedByCurrentUser: true });

    expect(await mongoose.connection.collection("reactions").countDocuments({
      postId: new mongoose.Types.ObjectId(postId),
    })).toBe(2);
    expect(await mongoose.connection.collection("reactions").countDocuments({
      userId: new mongoose.Types.ObjectId(owner.userId),
      postId: new mongoose.Types.ObjectId(postId),
    })).toBe(1);
  });

  test("duplicate concurrent reaction requests leave one reaction document", async () => {
    const owner = await registerAndLogin("owner");
    const created = await createPost(owner.token, { isForSale: false, price: 0 });

    await Promise.all([
      request(app).put(`/reactions/${created.body._id}/heart`).set("Authorization", `Bearer ${owner.token}`),
      request(app).put(`/reactions/${created.body._id}/heart`).set("Authorization", `Bearer ${owner.token}`),
    ]);

    expect(await mongoose.connection.collection("reactions").countDocuments({
      userId: new mongoose.Types.ObjectId(owner.userId),
      postId: new mongoose.Types.ObjectId(created.body._id),
    })).toBeLessThanOrEqual(1);
  });
});

describe("profiles", () => {
  test("profile update requires auth, normalizes instagram username, and only updates the authenticated user", async () => {
    const owner = await registerAndLogin("owner");
    const other = await registerAndLogin("other");

    await request(app)
      .patch("/users/me/profile")
      .send({ displayName: "No auth" })
      .expect(401);

    const updated = await request(app)
      .patch("/users/me/profile")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({
        displayName: "Owner Display",
        bio: "Travel photographer",
        avatarUrl: "https://example.com/avatar.jpg",
        instagramUsername: " @Owner.Gallery ",
      })
      .expect(200);

    expect(updated.body.instagramUsername).toBe("Owner.Gallery");
    expect(updated.body.password).toBeUndefined();

    await request(app)
      .patch("/users/me/profile")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ role: "admin" })
      .expect(400);

    const ownerProfile = await request(app).get(`/users/${owner.userId}/profile`).expect(200);
    const otherProfile = await request(app).get(`/users/${other.userId}/profile`).expect(200);
    expect(ownerProfile.body.user.displayName).toBe("Owner Display");
    expect(otherProfile.body.user.displayName).toBe("");
    expect(JSON.stringify(ownerProfile.body)).not.toContain("password");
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
      .get(`/boards/${board.body._id}`)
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

  test("public boards are exposed on profiles and private boards are hidden from public profiles", async () => {
    const owner = await registerAndLogin("owner");

    await request(app)
      .post("/boards")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ title: "Public board", visibility: "public" })
      .expect(201);

    await request(app)
      .post("/boards")
      .set("Authorization", `Bearer ${owner.token}`)
      .send({ title: "Private board", visibility: "private" })
      .expect(201);

    const publicProfile = await request(app).get(`/users/${owner.userId}/profile`).expect(200);
    expect(publicProfile.body.boards.map((board) => board.title)).toEqual(["Public board"]);

    const ownerProfile = await request(app)
      .get(`/users/${owner.userId}/profile`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);
    expect(ownerProfile.body.boards.map((board) => board.title).sort()).toEqual(["Private board", "Public board"]);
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
      .send({ postId: post.body._id, amount: 1, sellerId: other.userId, idempotencyKey: "purchase-flow-1" })
      .expect(201);

    expect(purchase.body.amount).toBe(75);
    expect(purchase.body.sellerId).toBe(owner.userId);
    expect(purchase.body.buyerId).toBe(buyer.userId);
    expect(purchase.body.amountMinor).toBe(7500);

    expect(await mongoose.connection.collection("purchases").countDocuments()).toBe(0);
    expect(await mongoose.connection.collection("orders").countDocuments()).toBe(1);
    expect(await mongoose.connection.collection("licence_grants").countDocuments({ status: "active" })).toBe(1);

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

  test("manual purchase route is unavailable in production", async () => {
    const owner = await registerAndLogin("owner");
    const buyer = await registerAndLogin("buyer");
    const post = await createPost(owner.token, { price: 75, isForSale: true });

    const { env } = require("../src/config/env");
    const originalIsProduction = env.isProduction;
    const originalNodeEnv = env.nodeEnv;
    const originalManualFlag = env.enableManualPurchases;
    env.isProduction = true;
    env.nodeEnv = "production";
    env.enableManualPurchases = true;

    await request(app)
      .post("/marketplace/purchases/manual")
      .set("Origin", env.clientOrigin)
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId: post.body._id, idempotencyKey: "prod-disabled-1" })
      .expect(404);

    env.isProduction = originalIsProduction;
    env.nodeEnv = originalNodeEnv;
    env.enableManualPurchases = originalManualFlag;
  });

  test("manual purchase route is unavailable when feature flag is disabled", async () => {
    const owner = await registerAndLogin("owner");
    const buyer = await registerAndLogin("buyer");
    const post = await createPost(owner.token, { price: 75, isForSale: true });

    const { env } = require("../src/config/env");
    const originalManualFlag = env.enableManualPurchases;
    env.enableManualPurchases = false;

    await request(app)
      .post("/marketplace/purchases/manual")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId: post.body._id, idempotencyKey: "flag-disabled-1" })
      .expect(404);

    env.enableManualPurchases = originalManualFlag;
  });
});
