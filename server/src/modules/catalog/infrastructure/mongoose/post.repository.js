const Post = require("./PostModel");
const PostMapper = require("./PostMapper");

const HIDDEN_STATUSES = ["draft", "hidden", "taken_down", "rejected"];

function publicPostQuery(query = {}) {
  return Post.find({
    $and: [
      query,
      { status: { $nin: HIDDEN_STATUSES } },
    ],
  }).select("-originalFilePath");
}

function findPublicById(postId) {
  return Post.findOne({
    _id: postId,
    status: { $nin: HIDDEN_STATUSES },
  }).select("-originalFilePath");
}

function setModerationStatus(postId, status) {
  return Post.findByIdAndUpdate(
    postId,
    { $set: { status } },
    { new: true, runValidators: true }
  ).select("-originalFilePath");
}

function findPrivateById(postId) {
  return Post.findById(postId).select("+originalFilePath");
}

function count(query = {}) {
  return Post.countDocuments({
    $and: [
      query,
      { status: { $nin: HIDDEN_STATUSES } },
    ],
  });
}

function create(data) {
  return Post.create(data);
}

function aggregatePublic(pipeline) {
  return Post.aggregate(pipeline);
}

function setHeartCount(postId, heartCount = 0) {
  const safeHeartCount = Math.max(0, heartCount);

  return Post.findByIdAndUpdate(
    postId,
    {
      $set: {
        heartCount: safeHeartCount,
      },
    },
    { new: true, runValidators: true }
  ).select("-originalFilePath");
}

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildFeedQuery({ after, city, search, ownerId, tags = [], excludeOwnerIds = [] }) {
  const filters = [{ status: { $nin: HIDDEN_STATUSES } }];

  if (city) {
    filters.push({ city });
  }

  if (ownerId) {
    filters.push({ ownerId });
  }

  if (Array.isArray(excludeOwnerIds) && excludeOwnerIds.length) {
    filters.push({ ownerId: { $nin: excludeOwnerIds } });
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

async function findFeedConnection({ first, after, city, search, ownerId, tags, excludeOwnerIds = [] }) {
  const query = buildFeedQuery({ after, city, search, ownerId, tags, excludeOwnerIds });
  const totalQuery = buildFeedQuery({ city, search, ownerId, tags, excludeOwnerIds });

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
  setHeartCount,
  setModerationStatus,
  findFeedConnection,
};
