class PostRepository {
  async create(_post) {
    throw new Error("PostRepository.create must be implemented");
  }

  async findPublicById(_postId) {
    throw new Error("PostRepository.findPublicById must be implemented");
  }

  async findPrivateById(_postId) {
    throw new Error("PostRepository.findPrivateById must be implemented");
  }
}

module.exports = PostRepository;
