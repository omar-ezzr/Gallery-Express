const bcrypt = require("bcrypt");
const request = require("supertest");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  graphQL,
  registerAndLogin,
} = require("./graphql/helpers");

let app;
let mongoServer;
let mongoose;

const pngBuffer = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAoAAAAKCAIAAAACUFjqAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAFElEQVQYlWNwaDiABzGMSjdgCRYApnyWAXPMulQAAAAASUVORK5CYII=",
  "base64"
);

jest.setTimeout(30000);

beforeAll(async () => {
  ({ app, mongoServer } = await createTestApp());
  mongoose = require("mongoose");
});

afterEach(clearDatabase);

afterAll(async () => {
  await closeTestApp(mongoServer);
});

test("registration hashes passwords and login verifies bcrypt hashes", async () => {
  await request(app)
    .post("/register")
    .send({ username: "secure-user", password: "password123" })
    .expect(201);

  const userDocument = await mongoose.connection.collection("admins").findOne({ username: "secure-user" });
  expect(userDocument.password).toBeUndefined();
  expect(userDocument.passwordHash).toBeTruthy();
  expect(userDocument.passwordHash).not.toBe("password123");
  await expect(bcrypt.compare("password123", userDocument.passwordHash)).resolves.toBe(true);

  const login = await request(app)
    .post("/login")
    .send({ username: "secure-user", password: "password123" })
    .expect(200);
  expect(login.body.token).toBeTruthy();
  expect(JSON.stringify(login.body)).not.toContain("passwordHash");
  expect(JSON.stringify(login.body)).not.toContain("password123");

  await request(app)
    .post("/login")
    .send({ username: "secure-user", password: "wrongpass" })
    .expect(401);
});

test("existing bcrypt hashes remain verifiable after dependency upgrade", async () => {
  const legacyHash = "$2b$04$gAMkethB6HoR8b3wot.elOzCODgEZuv4oZI7EAVlZQ6utbsqbSmsO";
  await expect(bcrypt.compare("password123", legacyHash)).resolves.toBe(true);
});

test("request parsers handle valid JSON, GraphQL JSON, malformed JSON, urlencoded bodies, and oversized JSON", async () => {
  await request(app)
    .get("/health")
    .expect(200)
    .expect(({ body }) => {
      expect(body.status).toBe("ok");
    });

  await request(app)
    .post("/register")
    .send({ username: "json-user", password: "password123" })
    .expect(201);

  await graphQL(app, "query { feed(input: { first: 1 }) { totalCount edges { node { id city } } } }").expect(200);

  await request(app)
    .post("/register")
    .set("Content-Type", "application/json")
    .send("{")
    .expect(400);

  await request(app)
    .post("/register")
    .set("Content-Type", "application/json")
    .send(JSON.stringify({ username: "x".repeat(120 * 1024), password: "password123" }))
    .expect(413);

  await request(app)
    .post("/register")
    .type("form")
    .send({ username: "form-user", password: "password123" })
    .expect(201);
});

test("multipart uploads still bypass JSON parsing and enforce image validation", async () => {
  const owner = await registerAndLogin(app, "upload-owner");

  await request(app)
    .post("/createPost")
    .set("Authorization", `Bearer ${owner.token}`)
    .field("title", "Valid upload")
    .field("city", "Rabat")
    .field("name", "Rabat")
    .field("description", "A valid travel image")
    .field("category", "Travel")
    .attach("articleImage", pngBuffer, { filename: "photo.png", contentType: "image/png" })
    .expect(201);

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
});
