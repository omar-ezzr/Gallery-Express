const MongoReactionRepository = require("./infrastructure/mongoose/repositories/MongoReactionRepository");
const MongoModerationRepository = require("./infrastructure/mongoose/repositories/MongoModerationRepository");
const MongoFollowRepository = require("./infrastructure/mongoose/repositories/MongoFollowRepository");
const createToggleHeart = require("./application/commands/ToggleHeart");
const createGetReactionSummary = require("./application/queries/GetReactionSummary");
const createModerationService = require("./application/moderation.service");
const createFollowService = require("./application/follow.service");
const catalogApi = require("../catalog");
const identityApi = require("../identity");

const reactionRepository = new MongoReactionRepository();
const moderationRepository = new MongoModerationRepository();
const followRepository = new MongoFollowRepository();
const toggleHeart = createToggleHeart({ reactionRepository, catalogApi });
const getReactionSummary = createGetReactionSummary({ reactionRepository });
const moderationService = createModerationService({
  moderationRepository,
  catalogApi,
  identityApi,
});
const followService = createFollowService({
  followRepository,
  moderationRepository,
  identityApi,
  catalogApi,
});

module.exports = {
  toggleHeart,
  getReactionSummary,
  getReactionSummariesByPostIds(postIds, currentUserId = "") {
    return reactionRepository.getSummariesByPostIds(postIds, currentUserId);
  },
  ...moderationService,
  ...followService,
};
