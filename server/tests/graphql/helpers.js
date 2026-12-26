const { MongoMemoryServer } = require("mongodb-memory-server");
const request = require("supertest");
const jwt = require("jsonwebtoken");

const pngBuffer = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAFElEQVQYlWNwaDiABzGMSjdgCRYApnyWAXPMulQAAAAASUVORK5CYII=",
  "base64"
);

async function createTestApp() {
  jest.resetModules();
  process.env.NODE_ENV = "test";
  process.env.SECRET = "test_secret_value";
  process.env.ENABLE_MANUAL_PURCHASES = "true";
  process.env.PORT = "3001";
  process.env.CLIENT_ORIGIN = "http://localhost:3000";
  process.env.GRAPHQL_MAX_DEPTH = "8";
  process.env.GRAPHQL_MAX_COMPLEXITY = "200";
  process.env.GRAPHQL_DEFAULT_PAGE_SIZE = "20";
  process.env.GRAPHQL_MAX_PAGE_SIZE = "50";

  const mongoServer = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1" } });
  process.env.MONGO_URL = mongoServer.getUri();
  const app = require("../../src/app")();
  const mongoose = require("mongoose");
  await mongoose.connect(process.env.MONGO_URL);

  return { app, mongoServer };
}

async function closeTestApp(mongoServer) {
  const mongoose = require("mongoose");
  await mongoose.disconnect();
  if (mongoServer) {
    await mongoServer.stop();
  }
}

async function clearDatabase() {
  const mongoose = require("mongoose");
  if (mongoose.connection.readyState === 1 && mongoose.connection.db) {
    await mongoose.connection.db.dropDatabase();
  }
}

function graphQL(app, query, variables = {}, token = "") {
  const call = request(app)
    .post("/graphql")
    .set("Content-Type", "application/json")
    .set("x-request-id", "test-request-id")
    .send({ query, variables });

  if (token) {
    call.set("Authorization", `Bearer ${token}`);
  }

  return call;
}

async function registerAndLogin(app, username) {
  await request(app).post("/register").send({ username, password: "password123" }).expect(201);
  const response = await request(app).post("/login").send({ username, password: "password123" }).expect(200);
  return response.body;
}

async function createPost(app, token, overrides = {}) {
  const response = await request(app)
    .post("/createPost")
    .set("Authorization", `Bearer ${token}`)
    .field("title", overrides.title || "Rabat blue hour")
    .field("city", overrides.city || "Rabat")
    .field("name", overrides.city || "Rabat")
    .field("description", overrides.description || "A valid travel image")
    .field("category", overrides.category || "Travel")
    .field("tags", overrides.tags || "sunset,morocco")
    .field("isForSale", String(overrides.isForSale ?? true))
    .field("price", String(overrides.price ?? 50))
    .field("currency", overrides.currency || "MAD")
    .field("licenseType", overrides.licenseType || "personal")
    .attach("articleImage", pngBuffer, { filename: "photo.png", contentType: "image/png" })
    .expect(201);

  return response.body;
}

function expiredToken(userId) {
  return jwt.sign({ id: userId }, process.env.SECRET, {
    expiresIn: "-1s",
    issuer: "sanpgallery-api",
    audience: "sanpgallery-client",
    subject: userId,
  });
}

module.exports = {
  createTestApp,
  closeTestApp,
  clearDatabase,
  graphQL,
  registerAndLogin,
  createPost,
  expiredToken,
};
