const AppError = require("../../src/shared/errors/AppError");
const { toGraphQLError } = require("../../src/shared/presentation/graphql/errors");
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

test("application errors map to safe GraphQL extensions", () => {
  const error = toGraphQLError(new AppError("Nope", 403, "FORBIDDEN"), { requestId: "req-1" });
  expect(error.extensions).toEqual({ code: "FORBIDDEN", requestId: "req-1" });
});

test("private board denial returns controlled error code", async () => {
  const response = await graphQL(app, "query { myBoards { id } }").expect(200);
  expect(response.body.errors[0].extensions.code).toBe("UNAUTHENTICATED");
  expect(JSON.stringify(response.body.errors)).not.toContain("JsonWebTokenError");
});
