class LicenceGrantRepository {
  async create(_licenceGrant) {
    throw new Error("LicenceGrantRepository.create must be implemented");
  }

  async save(_licenceGrant) {
    throw new Error("LicenceGrantRepository.save must be implemented");
  }

  async findByOrderId(_orderId) {
    throw new Error("LicenceGrantRepository.findByOrderId must be implemented");
  }

  async findActiveByBuyerAndPost(_buyerId, _postId) {
    throw new Error("LicenceGrantRepository.findActiveByBuyerAndPost must be implemented");
  }

  async findActiveByBuyerAndPosts(_buyerId, _postIds) {
    throw new Error("LicenceGrantRepository.findActiveByBuyerAndPosts must be implemented");
  }

  async findByOrderIds(_orderIds) {
    throw new Error("LicenceGrantRepository.findByOrderIds must be implemented");
  }
}

module.exports = LicenceGrantRepository;
