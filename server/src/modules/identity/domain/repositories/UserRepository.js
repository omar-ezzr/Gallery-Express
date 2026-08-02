class UserRepository {
  async create(_user) {
    throw new Error("UserRepository.create must be implemented");
  }

  async findByUsername(_username, _includePassword = false) {
    throw new Error("UserRepository.findByUsername must be implemented");
  }

  async findPublicById(_userId) {
    throw new Error("UserRepository.findPublicById must be implemented");
  }

  async updateProfile(_userId, _changes) {
    throw new Error("UserRepository.updateProfile must be implemented");
  }
}

module.exports = UserRepository;
