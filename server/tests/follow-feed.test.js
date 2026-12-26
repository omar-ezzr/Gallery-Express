const request = require("supertest");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  registerAndLogin,
  createPost,
} = require("./graphql/helpers");

jest.setTimeout(30000);

describe("Task 11: Follow/followers system and personalized Following feed", () => {
  let app;
  let mongoServer;

  beforeAll(async () => {
    ({ app, mongoServer } = await createTestApp());
  });

  afterEach(clearDatabase);

  afterAll(async () => {
    await closeTestApp(mongoServer);
  });

  test("follow/unfollow updates counts, rejects self-follow, and powers GET /feed/following", async () => {
    const follower = await registerAndLogin(app, "follow-viewer");
    const creatorA = await registerAndLogin(app, "creator-alpha");
    const creatorB = await registerAndLogin(app, "creator-beta");

    await createPost(app, creatorA.token, { title: "Alpha sunset", city: "Rabat" });
    await createPost(app, creatorB.token, { title: "Beta dunes", city: "Merzouga" });

    // Self-follow rejected
    await request(app)
      .post(`/follows/${follower.userId}`)
      .set("Authorization", `Bearer ${follower.token}`)
      .expect(400);

    // Following feed requires auth
    await request(app).get("/feed/following").expect(401);

    // Empty following feed initially
    const emptyFeed = await request(app)
      .get("/feed/following")
      .set("Authorization", `Bearer ${follower.token}`)
      .expect(200);
    expect(emptyFeed.body.posts).toHaveLength(0);

    // Follow creatorA (idempotent on duplicate follow)
    const followRes = await request(app)
      .post(`/follows/${creatorA.userId}`)
      .set("Authorization", `Bearer ${follower.token}`)
      .expect(201);
    expect(followRes.body).toMatchObject({
      following: true,
      followerCount: 1,
      followedByCurrentUser: true,
    });

    await request(app)
      .post(`/follows/${creatorA.userId}`)
      .set("Authorization", `Bearer ${follower.token}`)
      .expect(201);

    // Public profile exposes followStats
    const profileRes = await request(app)
      .get(`/users/${creatorA.userId}/profile`)
      .set("Authorization", `Bearer ${follower.token}`)
      .expect(200);
    expect(profileRes.body.followStats).toEqual({
      followerCount: 1,
      followingCount: 0,
      followedByCurrentUser: true,
    });

    // Following feed only includes creatorA's post
    const feedRes = await request(app)
      .get("/feed/following")
      .set("Authorization", `Bearer ${follower.token}`)
      .expect(200);
    expect(feedRes.body.posts).toHaveLength(1);
    expect(feedRes.body.posts[0].title).toBe("Alpha sunset");

    // Unfollow removes creatorA from following feed and decrements followerCount
    const unfollowRes = await request(app)
      .delete(`/follows/${creatorA.userId}`)
      .set("Authorization", `Bearer ${follower.token}`)
      .expect(200);
    expect(unfollowRes.body).toMatchObject({
      following: false,
      followerCount: 0,
      followedByCurrentUser: false,
    });

    const afterUnfollow = await request(app)
      .get("/feed/following")
      .set("Authorization", `Bearer ${follower.token}`)
      .expect(200);
    expect(afterUnfollow.body.posts).toHaveLength(0);
  });
});
