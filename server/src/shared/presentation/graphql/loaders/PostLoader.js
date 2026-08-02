const DataLoader = require("dataloader");

function normalizePost(post) {
  if (!post) {
    return null;
  }

  const data = post.toObject ? post.toObject() : post;
  return {
    ...data,
    id: data.id || data._id?.toString?.() || data._id,
    ownerId: data.ownerId?.toString?.() || data.ownerId,
  };
}

function createPostLoader({ catalog }) {
  return new DataLoader(async (postIds) => {
    const uniqueIds = Array.from(new Set(postIds.map((id) => id?.toString?.() || id)));
    const posts = await catalog.getPostsByIds(uniqueIds);
    const postsById = new Map(posts.map((post) => {
      const normalized = normalizePost(post);
      return [normalized.id?.toString?.() || normalized.id, normalized];
    }));

    return postIds.map((id) => postsById.get(id?.toString?.() || id) || null);
  });
}

module.exports = createPostLoader;
