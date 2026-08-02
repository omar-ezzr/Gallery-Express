class OrderRepository {
  async create(_order) {
    throw new Error("OrderRepository.create must be implemented");
  }

  async save(_order) {
    throw new Error("OrderRepository.save must be implemented");
  }

  async findById(_orderId) {
    throw new Error("OrderRepository.findById must be implemented");
  }

  async findByIdempotencyKey(_idempotencyKey) {
    throw new Error("OrderRepository.findByIdempotencyKey must be implemented");
  }

  async findBuyerOrders(_buyerId) {
    throw new Error("OrderRepository.findBuyerOrders must be implemented");
  }

  async findSellerOrders(_sellerId) {
    throw new Error("OrderRepository.findSellerOrders must be implemented");
  }
}

module.exports = OrderRepository;
