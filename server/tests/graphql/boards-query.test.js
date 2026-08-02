const request = require("supertest");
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

test("myBoards requires authentication", async () => {
  const response = await graphQL(app, "query { myBoards { id title } }").expect(200);
  expect(response.body.errors[0].extensions.code).toBe("UNAUTHENTICATED");
});

test("boards enforce public/private access and return saved posts in order", async () => {
  const owner = await registerAndLogin(app, "owner");
  const other = await registerAndLogin(app, "other");
  const firstPost = await createPost(app, owner.token, { title: "First", city: "Rabat" });
  const secondPost = await createPost(app, owner.token, { title: "Second", city: "Casa" });

  const publicBoard = await request(app)
    .post("/boards")
    .set("Authorization", `Bearer ${owner.token}`)
    .send({ title: "Public", visibility: "public" })
    .expect(201);

  const privateBoard = await request(app)
    .post("/boards")
    .set("Authorization", `Bearer ${owner.token}`)
    .send({ title: "Private", visibility: "private" })
    .expect(201);

  await request(app).post(`/boards/${publicBoard.body._id}/save/${firstPost._id}`).set("Authorization", `Bearer ${owner.token}`).expect(201);
  await request(app).post(`/boards/${publicBoard.body._id}/save/${secondPost._id}`).set("Authorization", `Bearer ${owner.token}`).expect(201);

  const myBoards = await graphQL(app, "query { myBoards { id title visibility } }", {}, owner.token).expect(200);
  expect(myBoards.body.data.myBoards.map((board) => board.title).sort()).toEqual(["Private", "Public"]);

  const publicAccess = await graphQL(app, `
    query ($id: ID!) {
      board(id: $id) {
        id
        title
        owner { username }
        savedPosts { post { id city } }
      }
    }
  `, { id: publicBoard.body._id }).expect(200);
  expect(publicAccess.body.errors).toBeUndefined();
  expect(publicAccess.body.data.board.savedPosts.map((item) => item.post.id)).toEqual([secondPost._id, firstPost._id]);

  const ownerPrivate = await graphQL(app, "query ($id: ID!) { board(id: $id) { id title } }", { id: privateBoard.body._id }, owner.token).expect(200);
  expect(ownerPrivate.body.data.board.title).toBe("Private");

  const otherPrivate = await graphQL(app, "query ($id: ID!) { board(id: $id) { id title } }", { id: privateBoard.body._id }, other.token).expect(200);
  expect(otherPrivate.body.errors[0].extensions.code).toBe("BOARD_FORBIDDEN");
});
