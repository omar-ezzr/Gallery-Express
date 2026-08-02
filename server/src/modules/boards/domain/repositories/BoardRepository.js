class BoardRepository {
  async create(_board) {
    throw new Error("BoardRepository.create must be implemented");
  }

  async findById(_boardId) {
    throw new Error("BoardRepository.findById must be implemented");
  }

  async findByOwner(_ownerId) {
    throw new Error("BoardRepository.findByOwner must be implemented");
  }

  async findForProfile(_ownerId, _viewerId = "") {
    throw new Error("BoardRepository.findForProfile must be implemented");
  }

  async save(_board) {
    throw new Error("BoardRepository.save must be implemented");
  }

  async deleteById(_boardId) {
    throw new Error("BoardRepository.deleteById must be implemented");
  }

  async deleteByOwner(_ownerId) {
    throw new Error("BoardRepository.deleteByOwner must be implemented");
  }
}

module.exports = BoardRepository;
