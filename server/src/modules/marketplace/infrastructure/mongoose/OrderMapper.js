const { Order } = require("../../domain/Order");

function toDomain(document) {
  if (!document) {
    return null;
  }

  const data = document.toObject ? document.toObject() : document;
  return new Order({
    id: data._id?.toString?.() || data._id,
    idempotencyKey: data.idempotencyKey || "",
    buyerId: data.buyerId?.toString?.() || data.buyerId,
    sellerId: data.sellerId?.toString?.() || data.sellerId,
    postId: data.postId?.toString?.() || data.postId,
    amountMinor: data.amountMinor,
    currency: data.currency,
    licenceType: data.licenceType,
    status: data.status,
    paymentProvider: data.paymentProvider,
    paymentReference: data.paymentReference,
    paidAt: data.paidAt,
    cancelledAt: data.cancelledAt,
    refundedAt: data.refundedAt,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  });
}

function toPersistence(entity) {
  return {
    buyerId: entity.buyerId,
    idempotencyKey: entity.idempotencyKey,
    sellerId: entity.sellerId,
    postId: entity.postId,
    amountMinor: entity.amountMinor,
    currency: entity.currency,
    licenceType: entity.licenceType,
    status: entity.status,
    paymentProvider: entity.paymentProvider,
    paymentReference: entity.paymentReference,
    paidAt: entity.paidAt,
    cancelledAt: entity.cancelledAt,
    refundedAt: entity.refundedAt,
  };
}

function toDTO(entity) {
  return entity ? { ...entity, _id: entity.id } : null;
}

module.exports = { toDomain, toPersistence, toDTO };
