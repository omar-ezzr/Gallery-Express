const User = require("../UserModel");
const UserRepository = require("../../../domain/repositories/UserRepository");

class MongoUserRepository extends UserRepository {
  create(data) {
    return User.create(data);
  }

  findByUsername(username, includePassword = false) {
    const query = User.findOne({ username });
    return includePassword ? query.select("+password +passwordHash") : query;
  }

  findPublicById(userId) {
    return User.findById(userId).select("_id username role accountStatus displayName avatarUrl bio instagramUsername createdAt");
  }

  findPublicByIds(userIds) {
    return User.find({ _id: { $in: userIds } }).select("_id username displayName avatarUrl instagramUsername");
  }

  findPublicByUsernameRegex(regex) {
    return User.find({ username: regex }).select("_id");
  }

  updateProfile(userId, changes) {
    return User.findByIdAndUpdate(userId, changes, { new: true, runValidators: true })
      .select("_id username role accountStatus displayName avatarUrl bio instagramUsername createdAt");
  }

  async exists(userId) {
    return Boolean(await User.exists({ _id: userId }));
  }
}

module.exports = MongoUserRepository;
