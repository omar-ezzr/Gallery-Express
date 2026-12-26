const request = require("supertest");
const { createCacheService } = require("../src/shared/cache/cacheService");
const { createRedisClient } = require("../src/shared/cache/redisClient");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  graphQL,
  registerAndLogin,
  createPost,
} = require("./graphql/helpers");

jest.setTimeout(30000);

function createInMemoryRedisMock() {
  const store = new Map();
  const ttls = new Map();
  let ready = true;

  const rawClient = {
    get: jest.fn(async (key) => (store.has(key) ? store.get(key) : null)),
    set: jest.fn(async (key, value, mode, ttl) => {
      store.set(key, value);
      if (mode === "EX") {
        ttls.set(key, ttl);
      }
      return "OK";
    }),
    del: jest.fn(async (...keys) => {
      let deleted = 0;
      for (const key of keys) {
        if (store.delete(key)) {
          ttls.delete(key);
          deleted += 1;
        }
      }
      return deleted;
    }),
    scan: jest.fn(async (_cursor, _matchFlag, pattern) => {
      const prefix = pattern.endsWith("*") ? pattern.slice(0, -1) : pattern;
      const matching = Array.from(store.keys()).filter((key) => key.startsWith(prefix));
      return ["0", matching];
    }),
  };

  return {
    store,
    ttls,
    rawClient,
    setReady(value) {
      ready = value;
    },
    redisClient: {
      isReady: () => ready,
      getClient: () => rawClient,
      warnOnce: jest.fn(),
      disconnect: jest.fn(async () => {}),
    },
  };
}

describe("Shared cacheService unit behavior", () => {
  test("fails open and warns once when REDIS_URL is unset or CACHE_ENABLED=false", async () => {
    const logger = { warn: jest.fn() };
    const unconfiguredClient = createRedisClient({ redisUrl: "", enabled: true, logger });
    unconfiguredClient.getClient();
    unconfiguredClient.getClient();

    expect(unconfiguredClient.isReady()).toBe(false);
    expect(logger.warn).toHaveBeenCalledTimes(1);

    const cache = createCacheService({ redisClient: unconfiguredClient, enabled: true, logger });
    expect(cache.isReady()).toBe(false);
    await expect(cache.get("post:123")).resolves.toBeNull();
    await expect(cache.set("post:123", { id: "123" }, 180)).resolves.toBe(false);
    await expect(cache.del("post:123")).resolves.toBe(0);
    await expect(cache.delByPrefix("feed:")).resolves.toBe(0);
  });

  test("fails open and logs warning once when Redis operations throw", async () => {
    const logger = { warn: jest.fn() };
    const failingClient = {
      isReady: () => true,
      getClient: () => ({
        get: jest.fn(async () => { throw new Error("ECONNREFUSED"); }),
        set: jest.fn(async () => { throw new Error("ECONNREFUSED"); }),
        del: jest.fn(async () => { throw new Error("ECONNREFUSED"); }),
        scan: jest.fn(async () => { throw new Error("ECONNREFUSED"); }),
      }),
    };

    const cache = createCacheService({ redisClient: failingClient, enabled: true, logger });
    await expect(cache.get("post:1")).resolves.toBeNull();
    await expect(cache.set("post:1", { ok: true }, 60)).resolves.toBe(false);
    await expect(cache.del("post:1")).resolves.toBe(0);
    await expect(cache.delByPrefix("feed:")).resolves.toBe(0);
    expect(logger.warn).toHaveBeenCalledTimes(1);
  });

  test("stores, retrieves, and deletes keys by prefix with SCAN", async () => {
    const mock = createInMemoryRedisMock();
    const cache = createCacheService({ redisClient: mock.redisClient, enabled: true });

    expect(cache.isReady()).toBe(true);
    await cache.set("feed:gql:1", { items: [1] }, 45);
    await cache.set("feed:gql:2", { items: [2] }, 45);
    await cache.set("post:abc", { id: "abc" }, 180);

    expect(mock.ttls.get("feed:gql:1")).toBe(45);
    expect(mock.ttls.get("post:abc")).toBe(180);
    await expect(cache.get("post:abc")).resolves.toEqual({ id: "abc" });

    const deleted = await cache.delByPrefix("feed:");
    expect(deleted).toBe(2);
    await expect(cache.get("feed:gql:1")).resolves.toBeNull();
    await expect(cache.get("post:abc")).resolves.toEqual({ id: "abc" });
  });
});

describe("Targeted read caching, invalidation, and user isolation", () => {
  let app;
  let mongoServer;
  let mockRedis;
  let cacheService;
  let postRepository;

  const feedQuery = `
    query Feed($input: FeedInput!) {
      feed(input: $input) {
        totalCount
        edges {
          node {
            id
            city
            reactionSummary {
              heartCount
              reactedByCurrentUser
            }
          }
        }
      }
    }
  `;

  const postQuery = `
    query Post($id: ID!) {
      post(id: $id) {
        id
        city
        reactionSummary {
          heartCount
          reactedByCurrentUser
        }
      }
    }
  `;

  beforeAll(async () => {
    ({ app, mongoServer } = await createTestApp());

    mockRedis = createInMemoryRedisMock();
    cacheService = createCacheService({ redisClient: mockRedis.redisClient, enabled: true });

    postRepository = require("../src/modules/catalog/infrastructure/mongoose/post.repository");
    const mediaModule = require("../src/modules/media");
    const identityModule = require("../src/modules/identity");
    const marketplaceModule = require("../src/modules/marketplace");
    const catalogService = require("../src/modules/catalog/application/catalog.service");
    const createGetFeedConnection = require("../src/modules/catalog/application/queries/GetFeedConnection");
    const { encodeCursor, decodeCursor } = require("../src/shared/presentation/graphql/pagination/cursor");
    const { env } = require("../src/config/env");

    catalogService.configureCatalogService({
      postRepository,
      mediaModule,
      identityModule,
      marketplaceModule,
      cacheService,
      getFeedConnectionQuery: createGetFeedConnection({
        postRepository,
        encodeCursor,
        decodeCursor,
        maxPageSize: env.graphqlMaxPageSize,
        defaultPageSize: env.graphqlDefaultPageSize,
        cacheService,
      }),
    });
  });

  afterEach(async () => {
    mockRedis.store.clear();
    mockRedis.ttls.clear();
    mockRedis.setReady(true);
    jest.restoreAllMocks();
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestApp(mongoServer);
  });

  test("caches repeated public feed and post reads and invalidates on writes", async () => {
    const owner = await registerAndLogin(app, "cache-owner");
    const post = await createPost(app, owner.token, { title: "Rabat", city: "Rabat", tags: "sunset,morocco" });

    const findFeedSpy = jest.spyOn(postRepository, "findFeedConnection");
    const findPostSpy = jest.spyOn(postRepository, "findPublicById");

    // 1. First feed read -> DB miss, populates cache (45s TTL)
    const feed1 = await graphQL(app, feedQuery, { input: { first: 10, tags: ["sunset", "morocco"] } }).expect(200);
    expect(feed1.body.data.feed.totalCount).toBe(1);
    expect(findFeedSpy).toHaveBeenCalledTimes(1);

    // 2. Repeated feed read with reordered tags -> cache hit, no extra DB call
    const feed2 = await graphQL(app, feedQuery, { input: { first: 10, tags: ["morocco", "sunset"] } }).expect(200);
    expect(feed2.body.data.feed.totalCount).toBe(1);
    expect(findFeedSpy).toHaveBeenCalledTimes(1);

    const feedKeys = Array.from(mockRedis.store.keys()).filter((k) => k.startsWith("feed:"));
    expect(feedKeys.length).toBe(1);
    expect(mockRedis.ttls.get(feedKeys[0])).toBe(45);

    // 3. First post read -> DB miss, populates cache (180s TTL)
    const post1 = await graphQL(app, postQuery, { id: post._id }).expect(200);
    expect(post1.body.data.post.id).toBe(post._id);
    expect(findPostSpy).toHaveBeenCalledTimes(1);

    // 4. Repeated post read -> cache hit, no extra DB call
    const post2 = await graphQL(app, postQuery, { id: post._id }).expect(200);
    expect(post2.body.data.post.id).toBe(post._id);
    expect(findPostSpy).toHaveBeenCalledTimes(1);
    expect(mockRedis.ttls.get(`post:${post._id}`)).toBe(180);

    // 5. Write (POST /createPost) invalidates feed:* cache
    await createPost(app, owner.token, { title: "Casa", city: "Casa", tags: "sunset,morocco" });
    expect(Array.from(mockRedis.store.keys()).filter((k) => k.startsWith("feed:"))).toEqual([]);

    const feed3 = await graphQL(app, feedQuery, { input: { first: 10, tags: ["sunset", "morocco"] } }).expect(200);
    expect(feed3.body.data.feed.totalCount).toBe(2);
    expect(findFeedSpy).toHaveBeenCalledTimes(2);

    // 6. Write (PUT /reactions/:postId/heart) invalidates post:<postId> and feed:*
    await request(app)
      .put(`/reactions/${post._id}/heart`)
      .set("Authorization", `Bearer ${owner.token}`)
      .expect(200);

    expect(mockRedis.store.has(`post:${post._id}`)).toBe(false);
    expect(Array.from(mockRedis.store.keys()).filter((k) => k.startsWith("feed:"))).toEqual([]);
  });

  test("never leaks reactedByCurrentUser between users across cached post and feed reads", async () => {
    const userA = await registerAndLogin(app, "user-a");
    const userB = await registerAndLogin(app, "user-b");
    const post = await createPost(app, userA.token, { title: "Chefchaouen", city: "Chefchaouen" });

    await request(app)
      .put(`/reactions/${post._id}/heart`)
      .set("Authorization", `Bearer ${userA.token}`)
      .expect(200);

    // User A reads post & feed -> populates caches
    const postAsA = await graphQL(app, postQuery, { id: post._id }, userA.token).expect(200);
    expect(postAsA.body.data.post.reactionSummary).toEqual({
      heartCount: 1,
      reactedByCurrentUser: true,
    });
    expect(mockRedis.store.has(`post:${post._id}`)).toBe(true);

    const feedAsA = await graphQL(app, feedQuery, { input: { first: 10 } }, userA.token).expect(200);
    expect(feedAsA.body.data.feed.edges[0].node.reactionSummary).toEqual({
      heartCount: 1,
      reactedByCurrentUser: true,
    });

    // User B reads the SAME cached post & feed -> must NOT see User A's reactedByCurrentUser
    const postAsB = await graphQL(app, postQuery, { id: post._id }, userB.token).expect(200);
    expect(postAsB.body.data.post.reactionSummary).toEqual({
      heartCount: 1,
      reactedByCurrentUser: false,
    });

    const feedAsB = await graphQL(app, feedQuery, { input: { first: 10 } }, userB.token).expect(200);
    expect(feedAsB.body.data.feed.edges[0].node.reactionSummary).toEqual({
      heartCount: 1,
      reactedByCurrentUser: false,
    });

    // Anonymous reader also sees reactedByCurrentUser: false
    const postAnon = await graphQL(app, postQuery, { id: post._id }).expect(200);
    expect(postAnon.body.data.post.reactionSummary).toEqual({
      heartCount: 1,
      reactedByCurrentUser: false,
    });

    // HTTP GET /posts/:id also preserves per-user reactedByCurrentUser while using cached post
    const httpAsA = await request(app)
      .get(`/posts/${post._id}`)
      .set("Authorization", `Bearer ${userA.token}`)
      .expect(200);
    expect(httpAsA.body.reactedByCurrentUser).toBe(true);

    const httpAsB = await request(app)
      .get(`/posts/${post._id}`)
      .set("Authorization", `Bearer ${userB.token}`)
      .expect(200);
    expect(httpAsB.body.reactedByCurrentUser).toBe(false);
  });

  test("fails open gracefully when Redis becomes unavailable during requests", async () => {
    const owner = await registerAndLogin(app, "failopen-owner");
    const post = await createPost(app, owner.token, { title: "Fes", city: "Fes" });

    // Simulate Redis going down
    mockRedis.setReady(false);

    const feedRes = await graphQL(app, feedQuery, { input: { first: 10 } }).expect(200);
    expect(feedRes.body.errors).toBeUndefined();
    expect(feedRes.body.data.feed.totalCount).toBe(1);

    const postRes = await graphQL(app, postQuery, { id: post._id }).expect(200);
    expect(postRes.body.errors).toBeUndefined();
    expect(postRes.body.data.post.id).toBe(post._id);
  });
});
