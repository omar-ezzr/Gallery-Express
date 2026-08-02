const AppError = require("../../../../shared/errors/AppError");
const { orderRepository } = require("../dependencies");

async function markOrderPaymentProcessing(orderId) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  order.transitionTo("payment_processing");
  return orderRepository.save(order);
}

module.exports = markOrderPaymentProcessing;
