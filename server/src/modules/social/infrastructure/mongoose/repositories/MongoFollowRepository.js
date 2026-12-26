const Follow = require("../FollowModel");

class MongoFollowRepository {
  async createFollow(followerId, followingId) {
    try {
      return await Follow.create({ followerId, followingId });
    } catch (error) {
      if (error.code === 11000) {
        return Follow.findOne({ followerId, followingId });
      }
      throw error;
    }
  }

  deleteFollow(followerId, followingId) {
    return Follow.findOneAndDelete({ followerId, followingId });
  }

  async isFollowing(followerId, followingId) {
    if (!followerId || !followingId) {
      return false;
    }
    return Boolean(await Follow.exists({ followerId, followingId }));
  }

  async findFollowingIds(followerId) {
    if (!followerId) {
      return [];
    }
    const docs = await Follow.find({ followerId }).select("followingId").lean();
    return docs.map((doc) => doc.followingId.toString());
  }

  countFollowers(userId) {
    return Follow.countDocuments({ followingId: userId });
  }

  countFollowing(userId) {
    return Follow.countDocuments({ followerId: userId });
  }
}

module.exports = MongoFollowRepository;
