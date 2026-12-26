const AppError = require("../../../../shared/errors/AppError");
const LicenceGrant = require("../../domain/LicenceGrant");
const { orderRepository, licenceGrantRepository } = require("../dependencies");

async function grantLicence(orderId, grantedAt = new Date()) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  let licenceGrant = await licenceGrantRepository.findByOrderId(order.id);
  if (!licenceGrant) {
    try {
      licenceGrant = await licenceGrantRepository.create(new LicenceGrant({
        orderId: order.id,
        buyerId: order.buyerId,
        sellerId: order.sellerId,
        postId: order.postId,
        licenceType: order.licenceType,
        status: "active",
        grantedAt,
      }));
    } catch (error) {
      if (error.code === 11000) {
        licenceGrant = await licenceGrantRepository.findByOrderId(order.id);
      } else {
        throw error;
      }
    }
  }

  if (order.status === "paid") {
    order.transitionTo("licence_granted", grantedAt);
    await orderRepository.save(order);
  }

  return licenceGrant;
}

module.exports = grantLicence;
