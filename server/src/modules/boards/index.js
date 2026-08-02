const MongoBoardRepository = require("./infrastructure/mongoose/repositories/MongoBoardRepository");
const MongoSavedPostRepository = require("./infrastructure/mongoose/repositories/MongoSavedPostRepository");
const createCreateBoard = require("./application/commands/CreateBoard");
const createUpdateBoard = require("./application/commands/UpdateBoard");
const createDeleteBoard = require("./application/commands/DeleteBoard");
const createSavePostToBoard = require("./application/commands/SavePostToBoard");
const createRemovePostFromBoard = require("./application/commands/RemovePostFromBoard");
const createGetBoardById = require("./application/queries/GetBoardById");
const createGetUserBoards = require("./application/queries/GetUserBoards");
const createGetBoardPosts = require("./application/queries/GetBoardPosts");
const createGetSaveState = require("./application/queries/GetSaveState");
const catalogApi = require("../catalog");

function getBoardsForProfile(ownerId, viewerId = "") {
  return boardRepository.findForProfile(ownerId, viewerId);
}

function deleteBoardsOwnedByUser(ownerId) {
  return boardRepository.deleteByOwner(ownerId);
}

const boardRepository = new MongoBoardRepository();
const savedPostRepository = new MongoSavedPostRepository();

const getBoardPosts = createGetBoardPosts({ savedPostRepository, catalogApi });

module.exports = {
  createBoard: createCreateBoard({ boardRepository }),
  updateBoard: createUpdateBoard({ boardRepository }),
  deleteBoard: createDeleteBoard({ boardRepository, savedPostRepository }),
  savePostToBoard: createSavePostToBoard({ boardRepository, savedPostRepository, catalogApi }),
  removePostFromBoard: createRemovePostFromBoard({ boardRepository, savedPostRepository, catalogApi }),
  getBoardById: createGetBoardById({ boardRepository, getBoardPosts }),
  getUserBoards: createGetUserBoards({ boardRepository }),
  getBoardPosts,
  getSaveState: createGetSaveState({ savedPostRepository }),
  getBoardsForProfile,
  deleteBoardsOwnedByUser,
};
