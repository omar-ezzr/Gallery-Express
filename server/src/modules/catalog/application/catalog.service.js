const AppError = require("../../../shared/errors/AppError");

let postRepository;
let mediaModule;
let identityModule;
let marketplaceModule;
let getFeedConnectionQuery;

function configureCatalogService(dependencies) {
  postRepository = dependencies.postRepository;
  mediaModule = dependencies.mediaModule;
  identityModule = dependencies.identityModule;
  marketplaceModule = dependencies.marketplaceModule;
  getFeedConnectionQuery = dependencies.getFeedConnectionQuery;
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function serializeOwner(user) {
  if (!user) {
    return null;
  }

  const data = user.toObject ? user.toObject() : user;
  return {
    _id: data._id?.toString?.() || data._id,
    username: data.username || "",
    displayName: data.displayName || "",
    avatarUrl: data.avatarUrl || "",
    instagramUsername: data.instagramUsername || "",
  };
}

function normalizeTags(tags) {
  if (!tags) {
    return [];
  }

  const values = Array.isArray(tags) ? tags : String(tags).split(",");
  return Array.from(new Set(values
    .map((tag) => String(tag).trim().replace(/^#+/, "").toLowerCase())
    .filter(Boolean)
  ));
}

function getPostOwnerId(post) {
  return post.ownerId?.toString?.() || post.ownerId || post.userID || "";
}

function sanitizePost(post) {
  const safePost = post?.toObject ? post.toObject() : { ...post };
  delete safePost.originalFilePath;
  return safePost;
}

async function enrichPostsWithOwners(posts, viewerId = "") {
  const safePosts = posts.map(sanitizePost);
  const ownerIds = Array.from(new Set(safePosts.map(getPostOwnerId).filter(Boolean)));
  const postIds = safePosts.map((post) => post._id?.toString?.() || post._id).filter(Boolean);

  const [owners, reactionSummaries] = await Promise.all([
    ownerIds.length ? identityModule.getUsersByIds(ownerIds) : [],
    postIds.length ? require("../../social").getReactionSummariesByPostIds(postIds, viewerId) : [],
  ]);
  const ownersById = new Map(owners.map((owner) => [owner._id.toString(), serializeOwner(owner)]));
  const summariesByPostId = new Map(reactionSummaries.map((summary) => [summary.postId, summary]));

  const purchasedIds = new Set();
  if (viewerId) {
    const ids = await marketplaceModule.getPurchasedPostIdsForBuyer(viewerId, safePosts.map((post) => post._id?.toString?.() || post._id));
    ids.forEach((id) => purchasedIds.add(id));
  }

  return safePosts.map((post) => {
    const postId = post._id?.toString?.() || post._id;
    const summary = summariesByPostId.get(postId) || {
      heartCount: post.heartCount ?? 0,
      reactedByCurrentUser: false,
    };

    return {
      ...post,
      city: post.city || post.name || "",
      title: post.title || post.city || post.name || "Untitled photo",
      tags: Array.isArray(post.tags) ? post.tags : [],
      ownerId: getPostOwnerId(post),
      userID: getPostOwnerId(post),
      heartCount: summary.heartCount ?? 0,
      reactedByCurrentUser: Boolean(summary.reactedByCurrentUser),
      reactionCount: summary.heartCount ?? 0,
      Heart: summary.heartCount ?? 0,
      owner: ownersById.get(getPostOwnerId(post)) || null,
      viewerHasPurchased: purchasedIds.has(postId),
    };
  });
}

async function buildPostsQuery({ city, search, category, tags, creator, creatorId }) {
  const filters = [];

  if (city) {
    filters.push({ $or: [{ city }, { name: city }] });
  }

  if (category) {
    filters.push({ category });
  }

  const tagList = normalizeTags(tags);
  if (tagList.length) {
    filters.push({ tags: { $all: tagList } });
  }

  if (creatorId) {
    filters.push({ $or: [{ ownerId: creatorId }, { userID: creatorId }] });
  }

  if (creator) {
    const safeRegex = new RegExp(escapeRegex(creator), "i");
    const matchingUsers = await identityModule.getUsersByUsernameSearch(safeRegex);
    const matchingOwnerIds = matchingUsers.map((user) => user._id);
    const matchingLegacyIds = matchingUsers.map((user) => user._id.toString());
    filters.push({ $or: [{ ownerId: { $in: matchingOwnerIds } }, { userID: { $in: matchingLegacyIds } }] });
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filters.push({
      $or: [
        { title: safeRegex },
        { city: safeRegex },
        { name: safeRegex },
        { description: safeRegex },
        { category: safeRegex },
        { tags: safeRegex },
      ],
    });
  }

  if (!filters.length) {
    return {};
  }

  return filters.length === 1 ? filters[0] : { $and: filters };
}

async function listPosts({ city, search, category, tags, creator, creatorId, page = 1, limit = 12, sort = "newest", viewerId = "" }) {
  const query = await buildPostsQuery({ city, search, category, tags, creator, creatorId });
  const skip = (page - 1) * limit;
  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    mostFavorited: { heartCount: -1, createdAt: -1 },
    mostSaved: { createdAt: -1 },
  };

  const [posts, total] = await Promise.all([
    postRepository.publicPostQuery(query).sort(sortMap[sort] || sortMap.newest).skip(skip).limit(limit),
    postRepository.count(query),
  ]);

  return {
    posts: await enrichPostsWithOwners(posts, viewerId),
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

async function getPost(postId, viewerId = "") {
  const post = await postRepository.findPublicById(postId);
  if (!post) {
    throw new AppError("Post not found", 404, "POST_NOT_FOUND");
  }

  const [enriched] = await enrichPostsWithOwners([post], viewerId);
  return enriched;
}

function getPostById(postId) {
  return postRepository.findPublicById(postId);
}

function getPrivatePostById(postId) {
  return postRepository.findPrivateById(postId);
}

function getPostsByIds(postIds) {
  return postRepository.publicPostQuery({ _id: { $in: postIds } });
}

function reconcilePostHeartCount(postId, heartCount) {
  return postRepository.setHeartCount(postId, heartCount);
}

async function getDownloadAssetMetadata(postId) {
  const post = await postRepository.findPrivateById(postId);
  if (!post) {
    return null;
  }

  return {
    _id: post._id.toString(),
    ownerId: getPostOwnerId(post),
    price: post.price,
    currency: post.currency || "MAD",
    isForSale: Boolean(post.isForSale),
    licenseType: post.licenseType || "personal",
    originalFilePath: post.originalFilePath,
  };
}

async function postExists(postId) {
  return Boolean(await postRepository.findPublicById(postId));
}

async function createPost({ body, file, userId }) {
  let previewImagePath;
  let originalFilePath;

  try {
    previewImagePath = await mediaModule.savePublicPreview(file.buffer, file.originalname);
    originalFilePath = await mediaModule.savePrivateOriginal(file.buffer, file.originalname);

    const post = await postRepository.create({
      title: body.title,
      city: body.city,
      description: body.description,
      category: body.category,
      tags: normalizeTags(body.tags),
      articleImage: previewImagePath,
      previewImagePath,
      originalFilePath,
      ownerId: userId,
      price: body.price,
      currency: body.currency,
      isForSale: body.isForSale,
      licenseType: body.licenseType,
    });

    const [enriched] = await enrichPostsWithOwners([post]);
    return enriched;
  } catch (error) {
    await Promise.all([
      mediaModule.deletePublicPreview(previewImagePath),
      mediaModule.deletePrivateOriginal(originalFilePath),
    ]);
    throw error;
  }
}

function getFeedConnection(input) {
  return getFeedConnectionQuery(input);
}

module.exports = {
  configureCatalogService,
  sanitizePost,
  enrichPostsWithOwners,
  listPosts,
  getPost,
  getPostById,
  getPrivatePostById,
  getPostsByIds,
  getPostOwnerId,
  reconcilePostHeartCount,
  getDownloadAssetMetadata,
  postExists,
  createPost,
  getFeedConnection,
};
