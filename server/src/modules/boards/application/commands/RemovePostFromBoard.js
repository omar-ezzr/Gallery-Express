const AppError = require("../../../../shared/errors/AppError");
const { assertOwner } = require("../boardRules");

function createRemovePostFromBoard({ boardRepository, savedPostRepository, catalogApi }) {
  return async function removePostFromBoard(boardId, postId, userId) {
    const board = await boardRepository.findById(boardId);
    assertOwner(board, userId);

    const post = await catalogApi.getPostById(postId);
    if (!post) {
      throw new AppError("Post not found", 404, "POST_NOT_FOUND");
    }

    await savedPostRepository.deleteOne({ boardId, postId, userId });
    return { message: "Post removed from board" };
  };
}

module.exports = createRemovePostFromBoard;
