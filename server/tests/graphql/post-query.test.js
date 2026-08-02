const mongoose = require("mongoose");
const { createTestApp, closeTestApp, clearDatabase, graphQL, registerAndLogin, createPost } = require("./helpers");

let app;
let mongoServer;

beforeAll(async () => {
  ({ app, mongoServer } = await createTestApp());
});

afterEach(clearDatabase);

afterAll(async () => {
  await closeTestApp(mongoServer);
});

test("post resolves owner, reaction summary, listing, and hides private fields", async () => {
  const owner = await registerAndLogin(app, "owner");
  const post = await createPost(app, owner.token, { city: "Rabat", price: 75, isForSale: true });
  await require("supertest")(app).put(`/updateLIKE/${post._id}`).set("Authorization", `Bearer ${owner.token}`).expect(200);

  const response = await graphQL(app, `
    query Post($id: ID!) {
      post(id: $id) {
        id
        city
        description
        previewUrl
        owner { id username }
        reactionSummary { count reactedByCurrentUser }
        listing { isForSale amountMinor currency licenceType }
        createdAt
        updatedAt
      }
    }
  `, { id: post._id }, owner.token).expect(200);

  expect(response.body.errors).toBeUndefined();
  expect(response.body.data.post.owner.username).toBe("owner");
  expect(response.body.data.post.reactionSummary).toEqual({ count: 1, reactedByCurrentUser: true });
  expect(response.body.data.post.listing.amountMinor).toBe(7500);
  expect(JSON.stringify(response.body.data)).not.toContain("originalFilePath");
  expect(JSON.stringify(response.body.data)).not.toContain("passwordHash");
});

test("missing post returns null", async () => {
  const response = await graphQL(app, "query ($id: ID!) { post(id: $id) { id } }", {
    id: new mongoose.Types.ObjectId().toString(),
  }).expect(200);
  expect(response.body.data.post).toBeNull();
});
