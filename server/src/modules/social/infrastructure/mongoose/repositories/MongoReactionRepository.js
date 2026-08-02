const ReactionRepository = require("../../../domain/repositories/ReactionRepository");
const ReactionModel = require("../ReactionModel");
const ReactionMapper = require("../ReactionMapper");

class MongoReactionRepository extends ReactionRepository {
  async create(reaction) {
    const document = await ReactionModel.create(ReactionMapper.toPersistence(reaction));
    return ReactionMapper.toDomain(document);
  }

  async deleteOne(query) {
    const document = await ReactionModel.findOneAndDelete(query);
    return ReactionMapper.toDomain(document);
  }

  count(postId, type = "like") {
    return ReactionModel.countDocuments({ postId, type });
  }

  async findUserReaction(userId, postId, type = "like") {
    const document = await ReactionModel.findOne({ userId, postId, type });
    return ReactionMapper.toDomain(document);
  }
}

module.exports = MongoReactionRepository;
