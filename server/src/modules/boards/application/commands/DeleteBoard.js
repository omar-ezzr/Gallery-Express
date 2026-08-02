const { assertOwner } = require("../boardRules");

function createDeleteBoard({ boardRepository, savedPostRepository }) {
  return async function deleteBoard(boardId, userId) {
    const board = await boardRepository.findById(boardId);
    assertOwner(board, userId);

    await Promise.all([
      savedPostRepository.deleteByBoard(boardId),
      boardRepository.deleteById(boardId),
    ]);

    return { message: "Board deleted successfully" };
  };
}

module.exports = createDeleteBoard;
