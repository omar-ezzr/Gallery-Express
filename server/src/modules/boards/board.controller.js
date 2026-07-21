const boardService = require("./board.service");

async function createBoard(req, res) {
  const board = await boardService.createBoard(req.body, req.user.id);
  return res.status(201).json(board);
}

async function listMyBoards(req, res) {
  const boards = await boardService.listMyBoards(req.user.id);
  return res.json(boards);
}

async function getBoard(req, res) {
  const boardData = await boardService.getBoard(req.params.id, req.user.id);
  return res.json(boardData);
}

async function updateBoard(req, res) {
  const board = await boardService.updateBoard(req.params.id, req.body, req.user.id);
  return res.json(board);
}

async function deleteBoard(req, res) {
  const result = await boardService.deleteBoard(req.params.id, req.user.id);
  return res.json(result);
}

async function savePost(req, res) {
  const result = await boardService.savePost(req.params.boardId, req.params.postId, req.user.id);
  return res.status(result.alreadySaved ? 200 : 201).json(result);
}

async function removeSavedPost(req, res) {
  const result = await boardService.removeSavedPost(req.params.boardId, req.params.postId, req.user.id);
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
