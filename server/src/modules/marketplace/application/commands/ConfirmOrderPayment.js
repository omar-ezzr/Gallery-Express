const AppError = require("../../../../shared/errors/AppError");
const { orderRepository } = require("../dependencies");

async function confirmOrderPayment(orderId, paidAt = new Date()) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  order.transitionTo("paid", paidAt);
  return orderRepository.save(order);
}

module.exports = confirmOrderPayment;
