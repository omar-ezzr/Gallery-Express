const AppError = require("../../../../shared/errors/AppError");
const { orderRepository } = require("../dependencies");
const grantLicence = require("./GrantLicence");
const { toOrderSummary } = require("../queries/GetBuyerOrderSummary");

function idsEqual(left, right) {
  return (left?.toString?.() || left) === (right?.toString?.() || right);
}

async function completeOrderPayment({ orderId, buyerId = null, paidAt = new Date() }) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  if (buyerId && !idsEqual(order.buyerId, buyerId)) {
    throw new AppError("You do not have access to this order", 403, "ORDER_ACCESS_DENIED");
  }

  if (order.status === "paid" || order.status === "licence_granted") {
    const licenceGrant = await grantLicence(order.id, paidAt);
    const updatedOrder = await orderRepository.findById(order.id);
    return {
      order: updatedOrder,
      licenceGrant,
      alreadyPaid: true,
      summary: toOrderSummary(updatedOrder),
    };
  }

  if (order.status === "pending") {
    order.transitionTo("payment_processing", paidAt);
    order.transitionTo("paid", paidAt);
    await orderRepository.save(order);
  } else if (order.status === "payment_processing") {
    order.transitionTo("paid", paidAt);
    await orderRepository.save(order);
  } else {
    throw new AppError("Order cannot be paid in its current state", 409, "INVALID_ORDER_STATE");
  }

  const licenceGrant = await grantLicence(order.id, paidAt);
  const updatedOrder = await orderRepository.findById(order.id);

  return {
    order: updatedOrder,
    licenceGrant,
    alreadyPaid: false,
    summary: toOrderSummary(updatedOrder),
  };
}

module.exports = completeOrderPayment;
