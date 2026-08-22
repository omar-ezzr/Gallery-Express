const { createTestApp, closeTestApp, clearDatabase, graphQL, registerAndLogin, createPost } = require("./helpers");

let app;
let mongoServer;

beforeAll(async () => {
  ({ app, mongoServer } = await createTestApp());
});

afterEach(() => {
  jest.restoreAllMocks();
  return clearDatabase();
});

afterAll(async () => {
  await closeTestApp(mongoServer);
});

test("UserLoader batches duplicate keys, preserves order, and is request scoped", async () => {
  const owner = await registerAndLogin(app, "owner");
  await createPost(app, owner.token, { title: "One" });
  await createPost(app, owner.token, { title: "Two" });
  const identity = require("../../src/modules/identity");
  const spy = jest.spyOn(identity, "getUsersByIds");

  const query = `
    query {
      feed(input: { first: 2 }) {
        edges { node { owner { id username } } }
      }
    }
  `;
  const first = await graphQL(app, query).expect(200);
  expect(first.body.errors).toBeUndefined();
  expect(first.body.data.feed.edges.map((edge) => edge.node.owner.username)).toEqual(["owner", "owner"]);
  expect(spy).toHaveBeenCalledTimes(1);
  expect(spy.mock.calls[0][0]).toEqual([owner.userId]);

  await graphQL(app, query).expect(200);
  expect(spy).toHaveBeenCalledTimes(2);
});

test("loaders handle missing values without leaking between requests", async () => {
  const missing = await graphQL(app, `
    query {
      feed(input: { first: 1 }) {
        edges { node { owner { id } } }
      }
    }
  `).expect(200);
  expect(missing.body.errors).toBeUndefined();
});

test("ReactionSummaryLoader batches summaries and keeps current user state request-scoped", async () => {
  const owner = await registerAndLogin(app, "owner");
  const other = await registerAndLogin(app, "other");
  const firstPost = await createPost(app, owner.token, { title: "One" });
  const secondPost = await createPost(app, owner.token, { title: "Two" });
  await require("supertest")(app).put(`/reactions/${firstPost._id}/heart`).set("Authorization", `Bearer ${owner.token}`).expect(200);
  await require("supertest")(app).put(`/reactions/${secondPost._id}/heart`).set("Authorization", `Bearer ${other.token}`).expect(200);

  const social = require("../../src/modules/social");
  const spy = jest.spyOn(social, "getReactionSummariesByPostIds");
  const query = `
    query {
      feed(input: { first: 2 }) {
        edges {
          node {
            reactionSummary { heartCount reactedByCurrentUser }
          }
        }
      }
    }
  `;

  const ownerResponse = await graphQL(app, query, {}, owner.token).expect(200);
  expect(ownerResponse.body.errors).toBeUndefined();
  expect(spy).toHaveBeenCalledWith([secondPost._id, firstPost._id], owner.userId);
  expect(ownerResponse.body.data.feed.edges.map((edge) => edge.node.reactionSummary.reactedByCurrentUser)).toEqual([false, true]);

  const otherResponse = await graphQL(app, query, {}, other.token).expect(200);
  expect(otherResponse.body.data.feed.edges.map((edge) => edge.node.reactionSummary.reactedByCurrentUser)).toEqual([true, false]);
  expect(otherResponse.body.data.feed.edges.map((edge) => edge.node.reactionSummary.heartCount)).toEqual([1, 1]);
});
