const AppError = require("../../../../shared/errors/AppError");
const { orderRepository, licenceGrantRepository } = require("../dependencies");

async function refundOrder(orderId, refundedAt = new Date()) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  order.transitionTo("refunded", refundedAt);
  const savedOrder = await orderRepository.save(order);
  const licenceGrant = await licenceGrantRepository.findByOrderId(order.id);
  if (licenceGrant) {
    licenceGrant.status = "refunded";
    licenceGrant.revokedAt = refundedAt;
    await licenceGrantRepository.save(licenceGrant);
  }

  return savedOrder;
}

module.exports = refundOrder;
