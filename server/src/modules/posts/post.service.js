const AppError = require("../../shared/errors/AppError");
const postRepository = require("./post.repository");
const fileStorage = require("../files/file-storage.service");

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildPostsQuery(city, search) {
  const filters = [];

  if (city) {
    filters.push({ name: city });
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filters.push({
      $or: [
        { name: safeRegex },
        { description: safeRegex },
      ],
    });
  }

  if (!filters.length) {
    return {};
  }

  return filters.length === 1 ? filters[0] : { $and: filters };
}

function sanitizePost(post) {
  const safePost = post?.toObject ? post.toObject() : { ...post };
  delete safePost.originalFilePath;
  return safePost;
}

async function listLegacyPosts(city) {
  const query = city ? { name: city } : {};
  return postRepository.publicPostQuery(query).sort({ createdAt: -1 });
}

async function listPosts({ city, search, page = 1, limit = 12 }) {
  const query = buildPostsQuery(city, search);
  const skip = (page - 1) * limit;

  const [posts, total] = await Promise.all([
    postRepository.publicPostQuery(query).sort({ createdAt: -1 }).skip(skip).limit(limit),
    postRepository.count(query),
  ]);

  return {
    posts,
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}

async function getPost(postId) {
  const post = await postRepository.findPublicById(postId);

  if (!post) {
    throw new AppError("Post not found", 404, "POST_NOT_FOUND");
  }

  return post;
}

async function createPost({ body, file, userId }) {
  let previewImagePath;
  let originalFilePath;

  try {
    previewImagePath = await fileStorage.savePublicPreview(file.buffer, file.originalname);
    originalFilePath = await fileStorage.savePrivateOriginal(file.buffer, file.originalname);

    const post = await postRepository.create({
      name: body.name,
      description: body.description,
      articleImage: previewImagePath,
      previewImagePath,
      originalFilePath,
      userID: userId,
      price: body.price,
      currency: body.currency,
      isForSale: body.isForSale,
      licenseType: body.licenseType,
    });

    return sanitizePost(post);
  } catch (error) {
    await Promise.all([
      fileStorage.deletePublicPreview(previewImagePath),
      fileStorage.deletePrivateOriginal(originalFilePath),
    ]);
    throw error;
  }
}

async function updateReaction(postId, reactionType, delta) {
  const field = reactionType === "LIKE" ? "LIKE" : "Heart";
  const post = await postRepository.updateReaction(postId, field, delta);

  if (!post) {
    throw new AppError("Post not found", 404, "POST_NOT_FOUND");
  }

  return sanitizePost(post);
}

module.exports = {
  sanitizePost,
  listLegacyPosts,
  listPosts,
  getPost,
  createPost,
  updateReaction,
};
