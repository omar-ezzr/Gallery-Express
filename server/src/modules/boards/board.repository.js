const Board = require("./board.model");
const SavedPost = require("./saved-post.model");

function createBoard(data) {
  return Board.create(data);
}

function findBoardsByOwner(ownerId) {
  return Board.find({ ownerId }).sort({ createdAt: -1 });
}

function findPublicBoardsForProfile(ownerId, viewerId = "") {
  const query = ownerId === viewerId
    ? { ownerId }
    : { ownerId, visibility: "public" };
  return Board.find(query).sort({ createdAt: -1 });
}

function findBoardById(boardId) {
  return Board.findById(boardId);
}

function deleteBoard(boardId) {
  return Board.findByIdAndDelete(boardId);
}

function deleteBoardsByOwner(ownerId) {
  return Board.deleteMany({ ownerId });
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
  findPublicBoardsForProfile,
  findBoardById,
  deleteBoard,
  deleteBoardsByOwner,
  deleteSavedPostsForBoard,
  findSavedPosts,
  findSavedPost,
  createSavedPost,
  deleteSavedPost,
};
