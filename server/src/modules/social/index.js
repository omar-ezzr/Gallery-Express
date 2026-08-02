const MongoReactionRepository = require("./infrastructure/mongoose/repositories/MongoReactionRepository");
const createAddReaction = require("./application/commands/AddReaction");
const createRemoveReaction = require("./application/commands/RemoveReaction");
const createGetReactionSummary = require("./application/queries/GetReactionSummary");
const catalogApi = require("../catalog");

const reactionRepository = new MongoReactionRepository();

module.exports = {
  addReaction: createAddReaction({ reactionRepository, catalogApi }),
  removeReaction: createRemoveReaction({ reactionRepository, catalogApi }),
  getReactionSummary: createGetReactionSummary({ reactionRepository }),
};
