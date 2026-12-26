const AppError = require("../../../shared/errors/AppError");

function idsEqual(left, right) {
  return (left?.toString?.() || left) === (right?.toString?.() || right);
}

function createFollowService({ followRepository, moderationRepository, identityApi, catalogApi }) {
  async function getFollowStats(userId, viewerId = "") {
    const [followerCount, followingCount, followedByCurrentUser] = await Promise.all([
      followRepository.countFollowers(userId),
      followRepository.countFollowing(userId),
      viewerId ? followRepository.isFollowing(viewerId, userId) : false,
    ]);

    return {
      followerCount,
      followingCount,
      followedByCurrentUser: Boolean(followedByCurrentUser),
    };
  }

  async function followUser({ followerId, targetUserId }) {
    if (idsEqual(followerId, targetUserId)) {
      throw new AppError("You cannot follow yourself", 400, "CANNOT_FOLLOW_SELF");
    }

    const exists = await identityApi.userExists(targetUserId);
    if (!exists) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }

    await followRepository.createFollow(followerId, targetUserId);
    const stats = await getFollowStats(targetUserId, followerId);
    return {
      following: true,
      targetUserId: String(targetUserId),
      ...stats,
    };
  }

  async function unfollowUser({ followerId, targetUserId }) {
    await followRepository.deleteFollow(followerId, targetUserId);
    const stats = await getFollowStats(targetUserId, followerId);
    return {
      following: false,
      targetUserId: String(targetUserId),
      ...stats,
    };
  }

  async function getFollowingIds(userId) {
    const [followingIds, blockedIds] = await Promise.all([
      followRepository.findFollowingIds(userId),
      moderationRepository ? moderationRepository.findBlockedUserIds(userId) : [],
    ]);
    const blockedSet = new Set(blockedIds);
    return followingIds.filter((id) => !blockedSet.has(id));
  }

  async function getFollowingFeed({ userId, page = 1, limit = 12 }) {
    const followingIds = await getFollowingIds(userId);
    if (!followingIds.length) {
      return {
        posts: [],
        page,
        limit,
        total: 0,
        totalPages: 1,
      };
    }

    return catalogApi.listPostsByOwnerIds({
      ownerIds: followingIds,
      page,
      limit,
      viewerId: userId,
    });
  }

  return {
    followUser,
    unfollowUser,
    getFollowStats,
    getFollowingIds,
    getFollowingFeed,
  };
}

module.exports = createFollowService;
