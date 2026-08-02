const AppError = require("../../../shared/errors/AppError");

function idsEqual(left, right) {
  return (left?.toString?.() || left) === (right?.toString?.() || right);
}

function assertBoardExists(board) {
  if (!board) {
    throw new AppError("Board not found", 404, "BOARD_NOT_FOUND");
  }
}

function assertOwner(board, userId) {
  assertBoardExists(board);
  if (!idsEqual(board.ownerId, userId)) {
    throw new AppError("You do not have access to this board", 403, "BOARD_FORBIDDEN");
  }
}

function assertReadable(board, userId = "") {
  assertBoardExists(board);
  if (board.visibility === "private" && !idsEqual(board.ownerId, userId)) {
    throw new AppError("You do not have access to this board", 403, "BOARD_FORBIDDEN");
  }
}

module.exports = {
  idsEqual,
  assertBoardExists,
  assertOwner,
  assertReadable,
};
