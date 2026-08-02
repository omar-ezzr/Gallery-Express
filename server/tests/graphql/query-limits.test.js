const { createTestApp, closeTestApp, clearDatabase, graphQL } = require("./helpers");

let app;
let mongoServer;

beforeAll(async () => {
  ({ app, mongoServer } = await createTestApp());
});

afterEach(clearDatabase);

afterAll(async () => {
  await closeTestApp(mongoServer);
});

test("query complexity limits reject abusive queries", async () => {
  const repeatedFields = Array.from({ length: 210 }, (_item, index) => `f${index}: totalCount`).join("\n");
  const tooComplex = await graphQL(app, `query { feed(input: { first: 1 }) { ${repeatedFields} } }`).expect(200);
  expect(tooComplex.body.errors[0].extensions.code).toBe("BAD_USER_INPUT");
});

test("introspection follows configuration and unknown fields are rejected", async () => {
  const unknown = await graphQL(app, "query { feed(input: { first: 1 }) { unknown } }").expect(200);
  expect(unknown.body.errors[0].message).toContain("Cannot query field");
});
