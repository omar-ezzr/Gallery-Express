const SavedPostRepository = require("../../../domain/repositories/SavedPostRepository");
const SavedPostModel = require("../SavedPostModel");

class MongoSavedPostRepository extends SavedPostRepository {
  create(savedPost) {
    return SavedPostModel.create(savedPost);
  }

  findOne(query) {
    return SavedPostModel.findOne(query);
  }

  findByBoard(boardId) {
    return SavedPostModel.find({ boardId }).sort({ createdAt: -1 });
  }

  deleteOne(query) {
    return SavedPostModel.findOneAndDelete(query);
  }

  deleteByBoard(boardId) {
    return SavedPostModel.deleteMany({ boardId });
  }
}

module.exports = MongoSavedPostRepository;
