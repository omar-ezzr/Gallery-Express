const boards = require("./index");

/**
 * @deprecated Compatibility adapter.
 * Canonical behavior lives in the Boards application layer.
 */

module.exports = {
  createBoard: boards.createBoard,
  listMyBoards: boards.getUserBoards,
  getBoard: boards.getBoardById,
  updateBoard: boards.updateBoard,
  deleteBoard: boards.deleteBoard,
  savePost: boards.savePostToBoard,
  removeSavedPost: boards.removePostFromBoard,
};
