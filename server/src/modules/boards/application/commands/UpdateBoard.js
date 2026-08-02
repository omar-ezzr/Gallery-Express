const { assertOwner } = require("../boardRules");

function createUpdateBoard({ boardRepository }) {
  return async function updateBoard(boardId, data, userId) {
    const board = await boardRepository.findById(boardId);
    assertOwner(board, userId);

    if (data.title !== undefined) {
      board.title = data.title;
    }

    if (data.description !== undefined) {
      board.description = data.description;
    }

    if (data.visibility !== undefined) {
      board.visibility = data.visibility;
    }

    return boardRepository.save(board);
  };
}

module.exports = createUpdateBoard;
