const socialModule = require("../../index");

async function followUser(req, res) {
  const result = await socialModule.followUser({
    followerId: req.user.id,
    targetUserId: req.params.userId,
  });
  return res.status(201).json(result);
}

async function unfollowUser(req, res) {
  const result = await socialModule.unfollowUser({
    followerId: req.user.id,
    targetUserId: req.params.userId,
  });
  return res.json(result);
}

async function getFollowStats(req, res) {
  const stats = await socialModule.getFollowStats(req.params.userId, req.user?.id || "");
  return res.json(stats);
}

async function getFollowingFeed(req, res) {
  const feed = await socialModule.getFollowingFeed({
    userId: req.user.id,
    page: req.query.page,
    limit: req.query.limit,
  });
  return res.json(feed);
}

module.exports = {
  followUser,
  unfollowUser,
  getFollowStats,
  getFollowingFeed,
};
