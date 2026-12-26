const AppError = require("../../../../shared/errors/AppError");

function createGetPublicProfile({ userRepository, boardsApi, catalogApi, socialApi, sanitizeUser }) {
  return async function getPublicProfile(userId, viewerId = "") {
    const user = await userRepository.findPublicById(userId);

    if (!user) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }

    const [postsResult, boards, followStats] = await Promise.all([
      catalogApi.listPosts({ creatorId: userId, page: 1, limit: 24, viewerId }),
      boardsApi.getBoardsForProfile(userId, viewerId),
      socialApi ? socialApi.getFollowStats(userId, viewerId) : {
        followerCount: 0,
        followingCount: 0,
        followedByCurrentUser: false,
      },
    ]);

    return {
      user: sanitizeUser(user),
      posts: postsResult.posts,
      boards,
      followStats,
    };
  };
}

module.exports = createGetPublicProfile;
