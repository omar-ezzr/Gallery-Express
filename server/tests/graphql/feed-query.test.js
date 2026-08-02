const mongoose = require("mongoose");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  graphQL,
  registerAndLogin,
  createPost,
} = require("./helpers");

let app;
let mongoServer;

const feedQuery = `
  query Feed($input: FeedInput!) {
    feed(input: $input) {
      totalCount
      pageInfo { hasNextPage endCursor }
      edges { cursor node { id city description previewUrl createdAt owner { id username } } }
    }
  }
`;

beforeAll(async () => {
  ({ app, mongoServer } = await createTestApp());
});

afterEach(clearDatabase);

afterAll(async () => {
  await closeTestApp(mongoServer);
});

test("feed supports cursor pagination with stable ordering and no duplicates", async () => {
  const owner = await registerAndLogin(app, "owner");
  const firstPost = await createPost(app, owner.token, { title: "First", city: "Rabat" });
  const secondPost = await createPost(app, owner.token, { title: "Second", city: "Casa" });
  const thirdPost = await createPost(app, owner.token, { title: "Third", city: "Rabat" });

  const firstPage = await graphQL(app, feedQuery, { input: { first: 2 } }).expect(200);
  expect(firstPage.body.errors).toBeUndefined();
  expect(firstPage.body.data.feed.totalCount).toBe(3);
  expect(firstPage.body.data.feed.pageInfo.hasNextPage).toBe(true);
  const firstIds = firstPage.body.data.feed.edges.map((edge) => edge.node.id);
  expect(firstIds).toEqual([thirdPost._id, secondPost._id]);

  const secondPage = await graphQL(app, feedQuery, {
    input: { first: 2, after: firstPage.body.data.feed.pageInfo.endCursor },
  }).expect(200);
  const secondIds = secondPage.body.data.feed.edges.map((edge) => edge.node.id);
  expect(secondIds).toEqual([firstPost._id]);
  expect(new Set([...firstIds, ...secondIds]).size).toBe(3);
  expect(secondPage.body.data.feed.pageInfo.hasNextPage).toBe(false);
});

test("feed validates malformed cursors and caps maximum page size", async () => {
  const owner = await registerAndLogin(app, "owner");
  await Promise.all(Array.from({ length: 55 }, (_item, index) => (
    createPost(app, owner.token, { title: `Post ${index}`, city: "Rabat" })
  )));

  const capped = await graphQL(app, feedQuery, { input: { first: 500 } }).expect(200);
  expect(capped.body.data.feed.edges).toHaveLength(50);

  const badCursor = await graphQL(app, feedQuery, { input: { first: 1, after: "not-a-cursor" } }).expect(200);
  expect(badCursor.body.errors[0].extensions.code).toBe("BAD_USER_INPUT");
});

test("feed filters by city, search, owner, tags, and returns empty results", async () => {
  const owner = await registerAndLogin(app, "owner");
  const other = await registerAndLogin(app, "other");
  await createPost(app, owner.token, { title: "Blue arches", city: "Rabat", tags: "blue,arches" });
  await createPost(app, other.token, { title: "Food market", city: "Casa", tags: "food,market" });

  const byCity = await graphQL(app, feedQuery, { input: { first: 10, city: "Rabat" } }).expect(200);
  expect(byCity.body.data.feed.edges).toHaveLength(1);

  const bySearch = await graphQL(app, feedQuery, { input: { first: 10, search: "market" } }).expect(200);
  expect(bySearch.body.data.feed.edges[0].node.city).toBe("Casa");

  const byOwner = await graphQL(app, feedQuery, { input: { first: 10, ownerId: owner.userId } }).expect(200);
  expect(byOwner.body.data.feed.edges).toHaveLength(1);

  const byTags = await graphQL(app, feedQuery, { input: { first: 10, tags: ["blue"] } }).expect(200);
  expect(byTags.body.data.feed.edges).toHaveLength(1);

  const empty = await graphQL(app, feedQuery, { input: { first: 10, ownerId: new mongoose.Types.ObjectId().toString() } }).expect(200);
  expect(empty.body.data.feed.totalCount).toBe(0);
  expect(empty.body.data.feed.pageInfo.endCursor).toBeNull();
});
