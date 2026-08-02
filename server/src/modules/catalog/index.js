const postRepository = require("./infrastructure/mongoose/post.repository");
const mediaModule = require("../media");
const identityModule = require("../identity");
const catalogService = require("./application/catalog.service");
const createGetFeedConnection = require("./application/queries/GetFeedConnection");
const { encodeCursor, decodeCursor } = require("../../shared/presentation/graphql/pagination/cursor");
const { env } = require("../../config/env");

const marketplaceModule = {
  getPurchasedPostIdsForBuyer(buyerId, postIds) {
    return require("../marketplace").getPurchasedPostIdsForBuyer(buyerId, postIds);
  },
};

catalogService.configureCatalogService({
  postRepository,
  mediaModule,
  identityModule,
  marketplaceModule,
  getFeedConnectionQuery: createGetFeedConnection({
    postRepository,
    encodeCursor,
    decodeCursor,
    maxPageSize: env.graphqlMaxPageSize,
    defaultPageSize: env.graphqlDefaultPageSize,
  }),
});

module.exports = {
  createPost: catalogService.createPost,
  getPostById: catalogService.getPostById,
  getPrivatePostById(postId) {
    return catalogService.getPrivatePostById(postId);
  },
  getPostsByIds: catalogService.getPostsByIds,
  getPostOwnerId(post) {
    return catalogService.getPostOwnerId(post);
  },
  getDownloadAssetMetadata(postId) {
    return catalogService.getDownloadAssetMetadata(postId);
  },
  postExists(postId) {
    return catalogService.postExists(postId);
  },
  updatePostReactionCount(postId, delta) {
    return catalogService.updatePostReactionCount(postId, delta);
  },
  reconcilePostReactionCount(postId, reactionCount) {
    return catalogService.reconcilePostReactionCount(postId, reactionCount);
  },
  listPosts: catalogService.listPosts,
  listLegacyPosts: catalogService.listLegacyPosts,
  getPost: catalogService.getPost,
  getFeedConnection: catalogService.getFeedConnection,
  enrichPostsWithOwners(posts, viewerId) {
    return catalogService.enrichPostsWithOwners(posts, viewerId);
  },
};
