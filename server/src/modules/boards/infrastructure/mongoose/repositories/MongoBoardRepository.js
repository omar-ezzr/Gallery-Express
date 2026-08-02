const BoardRepository = require("../../../domain/repositories/BoardRepository");
const BoardModel = require("../BoardModel");

class MongoBoardRepository extends BoardRepository {
  create(board) {
    return BoardModel.create(board);
  }

  findById(boardId) {
    return BoardModel.findById(boardId);
  }

  findByOwner(ownerId) {
    return BoardModel.find({ ownerId }).sort({ createdAt: -1 });
  }

  findForProfile(ownerId, viewerId = "") {
    const query = ownerId === viewerId
      ? { ownerId }
      : { ownerId, visibility: "public" };
    return BoardModel.find(query).sort({ createdAt: -1 });
  }

  save(board) {
    return board.save();
  }

  deleteById(boardId) {
    return BoardModel.findByIdAndDelete(boardId);
  }

  deleteByOwner(ownerId) {
    return BoardModel.deleteMany({ ownerId });
  }
}

module.exports = MongoBoardRepository;
