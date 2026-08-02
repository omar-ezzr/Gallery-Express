const OrderRepository = require("../../../domain/repositories/OrderRepository");
const OrderModel = require("../OrderModel");
const OrderMapper = require("../OrderMapper");

class MongoOrderRepository extends OrderRepository {
  async create(order) {
    const document = await OrderModel.create(OrderMapper.toPersistence(order));
    return OrderMapper.toDomain(document);
  }

  async save(order) {
    const document = await OrderModel.findByIdAndUpdate(
      order.id,
      OrderMapper.toPersistence(order),
      { new: true, runValidators: true }
    );
    return OrderMapper.toDomain(document);
  }

  async findById(orderId) {
    const document = await OrderModel.findById(orderId);
    return OrderMapper.toDomain(document);
  }

  async findByIdempotencyKey(idempotencyKey) {
    if (!idempotencyKey) {
      return null;
    }

    const document = await OrderModel.findOne({ idempotencyKey });
    return OrderMapper.toDomain(document);
  }

  async findBuyerOrders(buyerId) {
    const documents = await OrderModel.find({ buyerId }).sort({ createdAt: -1 });
    return documents.map(OrderMapper.toDomain);
  }

  async findSellerOrders(sellerId) {
    const documents = await OrderModel.find({ sellerId }).sort({ createdAt: -1 });
    return documents.map(OrderMapper.toDomain);
  }
}

module.exports = MongoOrderRepository;
