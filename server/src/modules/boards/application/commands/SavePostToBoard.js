const AppError = require("../../../../shared/errors/AppError");
const { assertOwner } = require("../boardRules");

function createSavePostToBoard({ boardRepository, savedPostRepository, catalogApi }) {
  return async function savePostToBoard(boardId, postId, userId) {
    const board = await boardRepository.findById(boardId);
    assertOwner(board, userId);

    const post = await catalogApi.getPostById(postId);
    if (!post) {
      throw new AppError("Post not found", 404, "POST_NOT_FOUND");
    }

    const existingSave = await savedPostRepository.findOne({ boardId, postId, userId });
    if (existingSave) {
      return {
        message: "Post already saved to this board",
        alreadySaved: true,
        savedPost: existingSave,
      };
    }

    try {
      const savedPost = await savedPostRepository.create({ boardId, postId, userId });
      return {
        message: "Post saved to board",
        alreadySaved: false,
        savedPost,
      };
    } catch (error) {
      if (error.code === 11000) {
        return {
          message: "Post already saved to this board",
          alreadySaved: true,
        };
      }

      throw error;
    }
  };
}

module.exports = createSavePostToBoard;
