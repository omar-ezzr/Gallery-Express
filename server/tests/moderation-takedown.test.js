const request = require("supertest");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  graphQL,
  registerAndLogin,
  createPost,
} = require("./graphql/helpers");

jest.setTimeout(30000);

describe("Task 4: Report/block, role-based moderation, and copyright takedown", () => {
  let app;
  let mongoServer;
  let mongoose;

  beforeAll(async () => {
    ({ app, mongoServer } = await createTestApp());
    mongoose = require("mongoose");
  });

  afterEach(clearDatabase);

  afterAll(async () => {
    await closeTestApp(mongoServer);
  });

  test("blocking a user hides their posts from REST and GraphQL feeds, and unblocking restores them", async () => {
    const viewer = await registerAndLogin(app, "viewer-user");
    const authorA = await registerAndLogin(app, "author-a");
    const authorB = await registerAndLogin(app, "author-b");

    await createPost(app, authorA.token, { title: "From A", city: "Rabat" });
    await createPost(app, authorB.token, { title: "From B", city: "Casa" });

    // Block authorA
    await request(app)
      .post(`/blocks/${authorA.userId}`)
      .set("Authorization", `Bearer ${viewer.token}`)
      .expect(201);

    // REST feed hides authorA's post for viewer, but still shows it for anonymous
    const viewerFeed = await request(app)
      .get("/posts")
      .set("Authorization", `Bearer ${viewer.token}`)
      .expect(200);
    expect(viewerFeed.body.posts).toHaveLength(1);
    expect(viewerFeed.body.posts[0].title).toBe("From B");

    const anonFeed = await request(app).get("/posts").expect(200);
    expect(anonFeed.body.posts).toHaveLength(2);

    // GraphQL feed also hides authorA's post for viewer
    const gqlRes = await graphQL(app, `
      query { feed(input: { first: 10 }) { totalCount edges { node { city } } } }
    `, {}, viewer.token).expect(200);
    expect(gqlRes.body.data.feed.totalCount).toBe(1);
    expect(gqlRes.body.data.feed.edges[0].node.city).toBe("Casa");

    // Unblock restores visibility
    await request(app)
      .delete(`/blocks/${authorA.userId}`)
      .set("Authorization", `Bearer ${viewer.token}`)
      .expect(200);

    const restoredFeed = await request(app)
      .get("/posts")
      .set("Authorization", `Bearer ${viewer.token}`)
      .expect(200);
    expect(restoredFeed.body.posts).toHaveLength(2);
  });

  test("role-based moderation enforces permissions, hides/restores posts, suspends accounts, and records audit logs", async () => {
    const reporter = await registerAndLogin(app, "normal-reporter");
    const target = await registerAndLogin(app, "target-author");
    const moderator = await registerAndLogin(app, "mod-user");

    // Promote moderator in DB
    await mongoose.connection.collection("admins").updateOne(
      { _id: new mongoose.Types.ObjectId(moderator.userId) },
      { $set: { role: "moderator" } }
    );

    const post = await createPost(app, target.token, { title: "Flagged photo", city: "Fes" });

    // Submit report
    const reportRes = await request(app)
      .post("/reports")
      .set("Authorization", `Bearer ${reporter.token}`)
      .send({
        targetType: "post",
        targetId: post._id,
        reason: "inappropriate",
        details: "Violates community guidelines",
      })
      .expect(201);
    const reportId = reportRes.body._id;

    // Regular user cannot access moderation endpoints
    await request(app)
      .get("/moderation/reports")
      .set("Authorization", `Bearer ${reporter.token}`)
      .expect(403);

    // Moderator lists queue and hides post
    const queue = await request(app)
      .get("/moderation/reports")
      .set("Authorization", `Bearer ${moderator.token}`)
      .expect(200);
    expect(queue.body.reports).toHaveLength(1);

    await request(app)
      .patch(`/moderation/reports/${reportId}`)
      .set("Authorization", `Bearer ${moderator.token}`)
      .send({ action: "hide_post", resolutionNote: "Hidden pending review" })
      .expect(200);

    // Hidden post is removed from public detail & feed
    await request(app).get(`/posts/${post._id}`).expect(404);
    const feedAfterHide = await request(app).get("/posts").expect(200);
    expect(feedAfterHide.body.posts).toHaveLength(0);

    // Moderator restores post
    await request(app)
      .patch(`/moderation/posts/${post._id}/status`)
      .set("Authorization", `Bearer ${moderator.token}`)
      .send({ status: "published", reason: "Cleared after review" })
      .expect(200);
    await request(app).get(`/posts/${post._id}`).expect(200);

    // Moderator suspends target user -> login rejected with 403
    await request(app)
      .patch(`/moderation/users/${target.userId}/status`)
      .set("Authorization", `Bearer ${moderator.token}`)
      .send({ accountStatus: "suspended", reason: "Repeated violations" })
      .expect(200);

    await request(app)
      .post("/login")
      .send({ username: "target-author", password: "password123" })
      .expect(403);

    // Audit log captured all 3 actions
    const audit = await request(app)
      .get("/moderation/audit-logs")
      .set("Authorization", `Bearer ${moderator.token}`)
      .expect(200);
    expect(audit.body.logs.map((l) => l.action)).toEqual(
      expect.arrayContaining(["report:hide_post", "post:published", "user:suspended"])
    );
  });

  test("copyright/DMCA takedown submission, admin approval delists post, and records audit log", async () => {
    const author = await registerAndLogin(app, "dmca-author");
    const moderator = await registerAndLogin(app, "dmca-mod");
    const admin = await registerAndLogin(app, "dmca-admin");

    await mongoose.connection.collection("admins").updateOne(
      { _id: new mongoose.Types.ObjectId(moderator.userId) },
      { $set: { role: "moderator" } }
    );
    await mongoose.connection.collection("admins").updateOne(
      { _id: new mongoose.Types.ObjectId(admin.userId) },
      { $set: { role: "admin" } }
    );

    const post = await createPost(app, author.token, { title: "Claimed photo", city: "Tanger" });

    const takedownRes = await request(app)
      .post("/takedowns")
      .send({
        postId: post._id,
        claimantName: "Original Photographer",
        claimantEmail: "rights@example.com",
        workDescription: "This photograph was captured by me in Tangier in 2025.",
        evidenceUrl: "https://example.com/original-portfolio",
      })
      .expect(201);
    const takedownId = takedownRes.body._id;
    expect(takedownRes.body.status).toBe("pending");

    // Moderator cannot approve DMCA takedown (admin-only)
    await request(app)
      .patch(`/moderation/takedowns/${takedownId}`)
      .set("Authorization", `Bearer ${moderator.token}`)
      .send({ decision: "approve" })
      .expect(403);

    // Admin approves -> post is delisted (taken_down) and logged in audit trail
    const approved = await request(app)
      .patch(`/moderation/takedowns/${takedownId}`)
      .set("Authorization", `Bearer ${admin.token}`)
      .send({ decision: "approve", resolutionNote: "Verified ownership proof" })
      .expect(200);
    expect(approved.body.status).toBe("approved");

    await request(app).get(`/posts/${post._id}`).expect(404);
    const feed = await request(app).get("/posts").expect(200);
    expect(feed.body.posts).toHaveLength(0);

    const audit = await request(app)
      .get("/moderation/audit-logs")
      .set("Authorization", `Bearer ${admin.token}`)
      .expect(200);
    expect(audit.body.logs[0]).toMatchObject({
      action: "takedown:approved",
      targetType: "takedown",
    });
  });
});
