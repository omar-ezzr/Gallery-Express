const AppError = require("../../../../shared/errors/AppError");
const { orderRepository, licenceGrantRepository, paymentGateway } = require("../dependencies");
const createOrder = require("./CreateOrder");

async function createCheckoutSession({ buyerId, postId, idempotencyKey = "" }) {
  const existingGrant = await licenceGrantRepository.findActiveByBuyerAndPost(buyerId, postId);
  if (existingGrant && existingGrant.canAuthorizeDownload()) {
    throw new AppError("You have already purchased this photo", 409, "ALREADY_PURCHASED");
  }

  const { order } = await createOrder({
    buyerId,
    postId,
    paymentProvider: paymentGateway.provider,
    idempotencyKey,
  });

  const session = await paymentGateway.createCheckoutSession({
    orderId: order.id,
    amountCentimes: order.amountMinor,
    currency: order.currency,
    buyerId,
    postId,
  });

  if (session.sessionId && order.paymentReference !== session.sessionId) {
    order.paymentReference = session.sessionId;
    await orderRepository.save(order);
  }

  return {
    orderId: order.id,
    amountCentimes: order.amountMinor,
    currency: order.currency,
    checkoutUrl: session.checkoutUrl,
  };
}

module.exports = createCheckoutSession;
