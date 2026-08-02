const AppError = require("../../../../shared/errors/AppError");
const { orderRepository } = require("../dependencies");

async function cancelOrder(orderId, cancelledAt = new Date()) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  order.transitionTo("cancelled", cancelledAt);
  return orderRepository.save(order);
}

module.exports = cancelOrder;
