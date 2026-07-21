const Board = require("./board.model");
const SavedPost = require("./saved-post.model");

function createBoard(data) {
  return Board.create(data);
}

function findBoardsByOwner(ownerId) {
  return Board.find({ ownerId }).sort({ createdAt: -1 });
}

function findBoardById(boardId) {
  return Board.findById(boardId);
}

function deleteBoard(boardId) {
  return Board.findByIdAndDelete(boardId);
}

function deleteSavedPostsForBoard(boardId) {
  return SavedPost.deleteMany({ boardId });
}

function findSavedPosts(boardId) {
  return SavedPost.find({ boardId }).sort({ createdAt: -1 });
}

function findSavedPost(query) {
  return SavedPost.findOne(query);
}

function createSavedPost(data) {
  return SavedPost.create(data);
}

function deleteSavedPost(query) {
  return SavedPost.findOneAndDelete(query);
}

module.exports = {
  createBoard,
  findBoardsByOwner,
  findBoardById,
  deleteBoard,
  deleteSavedPostsForBoard,
  findSavedPosts,
  findSavedPost,
  createSavedPost,
  deleteSavedPost,
};
