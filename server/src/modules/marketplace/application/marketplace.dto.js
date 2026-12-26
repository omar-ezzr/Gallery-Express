const LICENCE_TERMS = {
  personal: "Non-exclusive, non-transferable personal licence for non-commercial display, personal prints, and personal digital use.",
  commercial: "Non-exclusive worldwide commercial licence for editorial, marketing, web, and print projects; resale of the standalone file is prohibited.",
};

function toLegacyPurchaseDTO(order, post = null) {
  if (!order) {
    return null;
  }

  const licenceType = order.licenceType || "personal";
  const commissionMinor = order.platformCommissionMinor ?? 0;
  const sellerNetMinor = order.sellerNetMinor ?? Math.max(0, (order.amountMinor || 0) - commissionMinor);

  return {
    _id: order.id,
    orderId: order.id,
    buyerId: order.buyerId,
    sellerId: order.sellerId,
    postId: order.postId,
    amount: order.amountMinor / 100,
    amountMinor: order.amountMinor,
    platformCommissionMinor: commissionMinor,
    platformCommission: commissionMinor / 100,
    sellerNetMinor,
    sellerNet: sellerNetMinor / 100,
    payoutStatus: order.payoutStatus || "pending",
    currency: order.currency,
    status: order.status === "licence_granted" ? "completed" : order.status,
    orderStatus: order.status,
    paymentProvider: order.paymentProvider,
    licenseType: licenceType,
    licenceType,
    licenceTerms: LICENCE_TERMS[licenceType] || LICENCE_TERMS.personal,
    paidAt: order.paidAt,
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
    post,
  };
}

module.exports = {
  LICENCE_TERMS,
  toLegacyPurchaseDTO,
};
