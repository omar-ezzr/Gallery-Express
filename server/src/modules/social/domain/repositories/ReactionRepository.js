class ReactionRepository {
  async create(_reaction) {
    throw new Error("ReactionRepository.create must be implemented");
  }

  async findByUserAndPost(_userId, _postId) {
    throw new Error("ReactionRepository.findByUserAndPost must be implemented");
  }

  async deleteByUserAndPost(_userId, _postId) {
    throw new Error("ReactionRepository.deleteByUserAndPost must be implemented");
  }

  async getSummaryByPostId(_postId, _currentUserId = "") {
    throw new Error("ReactionRepository.getSummaryByPostId must be implemented");
  }

  async getSummariesByPostIds(_postIds, _currentUserId = "") {
    throw new Error("ReactionRepository.getSummariesByPostIds must be implemented");
  }
}

module.exports = ReactionRepository;
