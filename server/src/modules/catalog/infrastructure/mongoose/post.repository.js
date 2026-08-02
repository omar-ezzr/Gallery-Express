const Post = require("./PostModel");
const PostMapper = require("./PostMapper");

function publicPostQuery(query = {}) {
  return Post.find(query).select("-originalFilePath");
}

function findPublicById(postId) {
  return Post.findById(postId).select("-originalFilePath");
}

function findPrivateById(postId) {
  return Post.findById(postId).select("+originalFilePath");
}

function count(query = {}) {
  return Post.countDocuments(query);
}

function create(data) {
  return Post.create(data);
}

function aggregatePublic(pipeline) {
  return Post.aggregate(pipeline);
}

function updateReactionCount(postId, delta) {
  if (delta > 0) {
    return Post.findByIdAndUpdate(
      postId,
      { $inc: { reactionCount: 1 } },
      { new: true, runValidators: true }
    ).select("-originalFilePath");
  }

  return Post.findOneAndUpdate(
    { _id: postId, reactionCount: { $gt: 0 } },
    { $inc: { reactionCount: -1 } },
    { new: true, runValidators: true }
  ).select("-originalFilePath");
}

function setReactionCount(postId, reactionCount) {
  return Post.findByIdAndUpdate(
    postId,
    { $set: { reactionCount: Math.max(0, reactionCount) } },
    { new: true, runValidators: true }
  ).select("-originalFilePath");
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFeedQuery({ after, city, search, ownerId, tags = [] }) {
  const filters = [];

  if (city) {
    filters.push({ city });
  }

  if (ownerId) {
    filters.push({ ownerId });
  }

  if (tags.length) {
    filters.push({ tags: { $all: tags.map((tag) => String(tag).trim().replace(/^#+/, "").toLowerCase()).filter(Boolean) } });
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), "i");
    filters.push({
      $or: [
        { title: safeRegex },
        { city: safeRegex },
        { description: safeRegex },
        { category: safeRegex },
        { tags: safeRegex },
      ],
    });
  }

  if (after) {
    filters.push({
      $or: [
        { createdAt: { $lt: after.createdAt } },
        { createdAt: after.createdAt, _id: { $lt: after.id } },
      ],
    });
  }

  if (!filters.length) {
    return {};
  }

  return filters.length === 1 ? filters[0] : { $and: filters };
}

async function findFeedConnection({ first, after, city, search, ownerId, tags }) {
  const query = buildFeedQuery({ after, city, search, ownerId, tags });
  const totalQuery = buildFeedQuery({ city, search, ownerId, tags });

  const [documents, totalCount] = await Promise.all([
    Post.find(query)
      .select("-originalFilePath")
      .sort({ createdAt: -1, _id: -1 })
      .limit(first + 1),
    Post.countDocuments(totalQuery),
  ]);

  return {
    items: documents.slice(0, first).map(PostMapper.toDomain),
    hasNextPage: documents.length > first,
    totalCount,
  };
}

module.exports = {
  publicPostQuery,
  findPublicById,
  findPrivateById,
  count,
  create,
  aggregatePublic,
  updateReactionCount,
  setReactionCount,
  findFeedConnection,
};
