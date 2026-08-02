function toLegacyPurchaseDTO(order, post = null) {
  if (!order) {
    return null;
  }

  return {
    _id: order.id,
    orderId: order.id,
    buyerId: order.buyerId,
    sellerId: order.sellerId,
    postId: order.postId,
    amount: order.amountMinor / 100,
    amountMinor: order.amountMinor,
    currency: order.currency,
    status: order.status === "licence_granted" ? "completed" : order.status,
    orderStatus: order.status,
    paymentProvider: order.paymentProvider,
    licenseType: order.licenceType,
    licenceType: order.licenceType,
    paidAt: order.paidAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    post,
  };
}

module.exports = {
  toLegacyPurchaseDTO,
};
