class SavedPostRepository {
  async create(_savedPost) {
    throw new Error("SavedPostRepository.create must be implemented");
  }

  async findOne(_query) {
    throw new Error("SavedPostRepository.findOne must be implemented");
  }

  async findByBoard(_boardId) {
    throw new Error("SavedPostRepository.findByBoard must be implemented");
  }

  async deleteOne(_query) {
    throw new Error("SavedPostRepository.deleteOne must be implemented");
  }

  async deleteByBoard(_boardId) {
    throw new Error("SavedPostRepository.deleteByBoard must be implemented");
  }
}

module.exports = SavedPostRepository;
