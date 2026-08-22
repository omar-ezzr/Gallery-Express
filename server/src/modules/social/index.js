const MongoReactionRepository = require("./infrastructure/mongoose/repositories/MongoReactionRepository");
const createToggleHeart = require("./application/commands/ToggleHeart");
const createGetReactionSummary = require("./application/queries/GetReactionSummary");
const catalogApi = require("../catalog");

const reactionRepository = new MongoReactionRepository();
const toggleHeart = createToggleHeart({ reactionRepository, catalogApi });
const getReactionSummary = createGetReactionSummary({ reactionRepository });

module.exports = {
  toggleHeart,
  getReactionSummary,
  getReactionSummariesByPostIds(postIds, currentUserId = "") {
    return reactionRepository.getSummariesByPostIds(postIds, currentUserId);
  },
};
