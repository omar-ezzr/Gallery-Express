const AppError = require("../../../../shared/errors/AppError");
const { orderRepository } = require("../dependencies");

async function getOrderById(orderId) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  return order;
}

module.exports = getOrderById;
