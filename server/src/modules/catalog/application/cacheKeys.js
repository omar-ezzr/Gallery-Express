const FEED_CACHE_PREFIX = "feed:";
const POST_CACHE_PREFIX = "post:";
const FEED_CACHE_TTL_SECONDS = 45;
const POST_CACHE_TTL_SECONDS = 180;

function normalizeTagList(tags) {
  if (!tags) {
    return [];
  }
  const values = Array.isArray(tags) ? tags : String(tags).split(",");
  return Array.from(
    new Set(
      values
        .map((tag) => String(tag).trim().replace(/^#+/, "").toLowerCase())
        .filter(Boolean)
    )
  ).sort();
}

function postCacheKey(postId) {
  return `${POST_CACHE_PREFIX}${String(postId).trim()}`;
}

function feedCacheKey({
  first,
  after = "",
  city = "",
  search = "",
  ownerId = "",
  tags = [],
} = {}) {
  const normalized = {
    first: Number(first) || 20,
    after: after ? String(after).trim() : "",
    city: city ? String(city).trim() : "",
    search: search ? String(search).trim() : "",
    ownerId: ownerId ? String(ownerId).trim() : "",
    tags: normalizeTagList(tags),
  };

  return `${FEED_CACHE_PREFIX}gql:${JSON.stringify(normalized)}`;
}

function listPostsCacheKey({
  city = "",
  search = "",
  category = "",
  tags = [],
  creator = "",
  creatorId = "",
  page = 1,
  limit = 12,
  sort = "newest",
} = {}) {
  const normalized = {
    city: city ? String(city).trim() : "",
    search: search ? String(search).trim() : "",
    category: category ? String(category).trim() : "",
    tags: normalizeTagList(tags),
    creator: creator ? String(creator).trim() : "",
    creatorId: creatorId ? String(creatorId).trim() : "",
    page: Number(page) || 1,
    limit: Number(limit) || 12,
    sort: sort ? String(sort).trim() : "newest",
  };

  return `${FEED_CACHE_PREFIX}http:${JSON.stringify(normalized)}`;
}

module.exports = {
  FEED_CACHE_PREFIX,
  POST_CACHE_PREFIX,
  FEED_CACHE_TTL_SECONDS,
  POST_CACHE_TTL_SECONDS,
  postCacheKey,
  feedCacheKey,
  listPostsCacheKey,
};
