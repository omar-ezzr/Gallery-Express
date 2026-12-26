const postRepository = require("./infrastructure/mongoose/post.repository");
const mediaModule = require("../media");
const identityModule = require("../identity");
const catalogService = require("./application/catalog.service");
const createGetFeedConnection = require("./application/queries/GetFeedConnection");
const { encodeCursor, decodeCursor } = require("../../shared/presentation/graphql/pagination/cursor");
const { cacheService } = require("../../shared/cache");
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
  reconcilePostHeartCount(postId, heartCount) {
    return catalogService.reconcilePostHeartCount(postId, heartCount);
  },
  setPostModerationStatus(postId, status) {
    return catalogService.setPostModerationStatus(postId, status);
  },
  listPosts: catalogService.listPosts,
  listPostsByOwnerIds: catalogService.listPostsByOwnerIds,
  getPost: catalogService.getPost,
  getFeedConnection: catalogService.getFeedConnection,
  invalidatePostCaches: catalogService.invalidatePostCaches,
  enrichPostsWithOwners(posts, viewerId) {
    return catalogService.enrichPostsWithOwners(posts, viewerId);
  },
};
