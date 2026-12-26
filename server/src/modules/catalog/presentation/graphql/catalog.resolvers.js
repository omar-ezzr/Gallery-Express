const { encodeCursor } = require("../../../../shared/presentation/graphql/pagination/cursor");
const { createPageInfo } = require("../../../../shared/presentation/graphql/pagination/pageInfo");

function normalizePost(post) {
  if (!post) {
    return null;
  }

  const data = post.toObject ? post.toObject() : post;
  return {
    ...data,
    id: data.id || data._id?.toString?.() || data._id,
    ownerId: data.ownerId?.toString?.() || data.ownerId,
    previewUrl: data.previewUrl || data.previewImagePath || data.articleImage,
    licenceType: data.licenceType || data.licenseType,
  };
}

module.exports = {
  Query: {
    feed: async (_source, { input }, context) => {
      const excludeOwnerIds = context.currentUser?.id && context.modules.social?.getBlockedUserIds
        ? await context.modules.social.getBlockedUserIds(context.currentUser.id)
        : [];
      const connection = await context.modules.catalog.getFeedConnection({
        ...input,
        excludeOwnerIds,
      });
      return {
        edges: connection.items.map((post) => {
          const node = normalizePost(post);
          return {
            cursor: encodeCursor({ createdAt: node.createdAt, id: node.id }),
            node,
          };
        }),
        pageInfo: createPageInfo(connection),
        totalCount: connection.totalCount,
      };
    },
    post: async (_source, { id }, context) => {
      try {
        const post = await context.modules.catalog.getPostById(id);
        return normalizePost(post);
      } catch (error) {
        if (error.statusCode === 404) {
          return null;
        }
        throw error;
      }
    },
  },
  Post: {
    id: (post) => post.id || post._id?.toString?.() || post._id,
    city: (post) => post.city || "",
    description: (post) => post.description || "",
    previewUrl: (post) => post.previewUrl || post.previewImagePath || post.articleImage || "",
    owner: (post, _args, context) => context.loaders.userById.load(post.ownerId),
    reactionSummary: (post, _args, context) => context.loaders.reactionSummaryByPostId.load(post.id),
    listing: (post, _args, context) => context.loaders.listingByPost.load(post),
    createdAt: (post) => post.createdAt,
    updatedAt: (post) => post.updatedAt,
  },
};
