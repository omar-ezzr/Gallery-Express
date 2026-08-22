const ReactionRepository = require("../../../domain/repositories/ReactionRepository");
const ReactionModel = require("../ReactionModel");
const ReactionMapper = require("../ReactionMapper");

class MongoReactionRepository extends ReactionRepository {
  async create(reaction) {
    await ReactionModel.createIndexes();
    const document = await ReactionModel.create(ReactionMapper.toPersistence(reaction));
    return ReactionMapper.toDomain(document);
  }

  async findByUserAndPost(userId, postId) {
    const document = await ReactionModel.findOne({ userId, postId });
    return ReactionMapper.toDomain(document);
  }

  async deleteByUserAndPost(userId, postId) {
    const document = await ReactionModel.findOneAndDelete({ userId, postId });
    return ReactionMapper.toDomain(document);
  }

  async getSummaryByPostId(postId, currentUserId = "") {
    const [summary] = await this.getSummariesByPostIds([postId], currentUserId);
    return summary;
  }

  async getSummariesByPostIds(postIds, currentUserId = "") {
    const uniquePostIds = Array.from(new Set(postIds.map((postId) => postId?.toString?.() || String(postId))));
    const ObjectId = ReactionModel.db.base.Types.ObjectId;
    const validPostIds = uniquePostIds.filter((postId) => ObjectId.isValid(postId)).map((postId) => new ObjectId(postId));
    const [counts, viewerReactions] = await Promise.all([
      ReactionModel.aggregate([
        { $match: { postId: { $in: validPostIds } } },
        { $group: { _id: "$postId", count: { $sum: 1 } } },
      ]),
      currentUserId
        ? ReactionModel.find({ userId: currentUserId, postId: { $in: uniquePostIds } }).select("postId").lean()
        : [],
    ]);

    const byPostId = new Map(uniquePostIds.map((postId) => [postId, {
      postId,
      heartCount: 0,
      reactedByCurrentUser: false,
    }]));

    counts.forEach((item) => {
      const postId = item._id.toString();
      const summary = byPostId.get(postId);
      if (!summary) {
        return;
      }
      summary.heartCount = item.count;
    });

    viewerReactions.forEach((reaction) => {
      const postId = reaction.postId.toString();
      const summary = byPostId.get(postId);
      if (summary) {
        summary.reactedByCurrentUser = true;
      }
    });

    return postIds.map((postId) => {
      const key = postId?.toString?.() || String(postId);
      const summary = byPostId.get(key) || {
        postId: key,
        heartCount: 0,
        reactedByCurrentUser: false,
      };
      return summary;
    });
  }

}

module.exports = MongoReactionRepository;
