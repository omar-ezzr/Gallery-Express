const { assertReadable } = require("../boardRules");

function createGetBoardById({ boardRepository, getBoardPosts }) {
  return async function getBoardById(boardId, userId = "") {
    const board = await boardRepository.findById(boardId);
    assertReadable(board, userId);

    return {
      board,
      savedPosts: await getBoardPosts(boardId),
    };
  };
}

module.exports = createGetBoardById;
