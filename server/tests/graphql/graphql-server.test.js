const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  graphQL,
  registerAndLogin,
  expiredToken,
} = require("./helpers");

let app;
let mongoServer;

beforeAll(async () => {
  ({ app, mongoServer } = await createTestApp());
});

afterEach(clearDatabase);

afterAll(async () => {
  await closeTestApp(mongoServer);
});

test("/graphql is mounted and handles public requests", async () => {
  const response = await graphQL(app, "query { feed(input: { first: 2 }) { totalCount edges { node { id city } } } }").expect(200);
  expect(response.body.errors).toBeUndefined();
  expect(response.body.data.feed.totalCount).toBe(0);
});

test("invalid syntax and unknown fields return controlled GraphQL errors", async () => {
  const syntax = await graphQL(app, "query {").expect(200);
  expect(syntax.body.errors[0].extensions.code).toBeTruthy();

  const unknown = await graphQL(app, "query { missingField }").expect(200);
  expect(unknown.body.errors[0].message).toContain("Cannot query field");
});

test("context receives request ID and authenticated requests resolve current user", async () => {
  const user = await registerAndLogin(app, "owner");
  const response = await graphQL(app, "query { myBoards { id title } }", {}, user.token).expect(200);
  expect(response.body.errors).toBeUndefined();
  expect(response.body.data.myBoards).toEqual([]);
});

test("invalid and expired JWTs return UNAUTHENTICATED", async () => {
  const invalid = await graphQL(app, "query { myBoards { id } }", {}, "invalid").expect(200);
  expect(invalid.body.errors[0].extensions.code).toBe("UNAUTHENTICATED");

  const user = await registerAndLogin(app, "expired");
  const expired = await graphQL(app, "query { myBoards { id } }", {}, expiredToken(user.userId)).expect(200);
  expect(expired.body.errors[0].extensions.code).toBe("UNAUTHENTICATED");
});
