const AppError = require("../../../../shared/errors/AppError");

function createGetPublicProfile({ userRepository, boardsApi, catalogApi, sanitizeUser }) {
  return async function getPublicProfile(userId, viewerId = "") {
    const user = await userRepository.findPublicById(userId);

    if (!user) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }

    const [postsResult, boards] = await Promise.all([
      catalogApi.listPosts({ creatorId: userId, page: 1, limit: 24 }),
      boardsApi.getBoardsForProfile(userId, viewerId),
    ]);

    return {
      user: sanitizeUser(user),
      posts: postsResult.posts,
      boards,
    };
  };
}

module.exports = createGetPublicProfile;
