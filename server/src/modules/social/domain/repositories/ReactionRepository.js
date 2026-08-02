class ReactionRepository {
  async create(_reaction) {
    throw new Error("ReactionRepository.create must be implemented");
  }

  async deleteOne(_query) {
    throw new Error("ReactionRepository.deleteOne must be implemented");
  }

  async count(_postId, _type = "like") {
    throw new Error("ReactionRepository.count must be implemented");
  }

  async findUserReaction(_userId, _postId, _type = "like") {
    throw new Error("ReactionRepository.findUserReaction must be implemented");
  }
}

module.exports = ReactionRepository;
