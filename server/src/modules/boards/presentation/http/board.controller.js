const boards = require("../../index");

async function createBoard(req, res) {
  const board = await boards.createBoard(req.body, req.user.id);
  return res.status(201).json(board);
}

async function listMyBoards(req, res) {
  const result = await boards.getUserBoards(req.user.id);
  return res.json(result);
}

async function getBoard(req, res) {
  const boardData = await boards.getBoardById(req.params.id, req.user?.id || "");
  return res.json(boardData);
}

async function updateBoard(req, res) {
  const board = await boards.updateBoard(req.params.id, req.body, req.user.id);
  return res.json(board);
}

async function deleteBoard(req, res) {
  const result = await boards.deleteBoard(req.params.id, req.user.id);
  return res.json(result);
}

async function savePost(req, res) {
  const result = await boards.savePostToBoard(req.params.boardId, req.params.postId, req.user.id);
  return res.status(result.alreadySaved ? 200 : 201).json(result);
}

async function removeSavedPost(req, res) {
  const result = await boards.removePostFromBoard(req.params.boardId, req.params.postId, req.user.id);
  return res.json(result);
}

module.exports = {
  createBoard,
  listMyBoards,
  getBoard,
  updateBoard,
  deleteBoard,
  savePost,
  removeSavedPost,
};
