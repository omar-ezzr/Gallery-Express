const request = require("supertest");
const { createTestApp, closeTestApp, clearDatabase, graphQL, registerAndLogin } = require("./helpers");

let app;
let mongoServer;

beforeAll(async () => {
  ({ app, mongoServer } = await createTestApp());
});

afterEach(clearDatabase);

afterAll(async () => {
  await closeTestApp(mongoServer);
});

test("public feed/post work without token while authenticated queries derive identity from context", async () => {
  const owner = await registerAndLogin(app, "owner");
  const board = await request(app).post("/boards").set("Authorization", `Bearer ${owner.token}`).send({ title: "Mine" }).expect(201);

  const publicFeed = await graphQL(app, "query { feed(input: { first: 1 }) { totalCount } }").expect(200);
  expect(publicFeed.body.errors).toBeUndefined();

  const myBoards = await graphQL(app, "query { myBoards { id title } }", {}, owner.token).expect(200);
  expect(myBoards.body.data.myBoards).toEqual([{ id: board.body._id, title: "Mine" }]);
});
