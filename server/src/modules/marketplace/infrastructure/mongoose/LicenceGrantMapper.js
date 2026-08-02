const LicenceGrant = require("../../domain/LicenceGrant");

function toDomain(document) {
  if (!document) {
    return null;
  }

  const data = document.toObject ? document.toObject() : document;
  return new LicenceGrant({
    id: data._id?.toString?.() || data._id,
    orderId: data.orderId?.toString?.() || data.orderId,
    buyerId: data.buyerId?.toString?.() || data.buyerId,
    sellerId: data.sellerId?.toString?.() || data.sellerId,
    postId: data.postId?.toString?.() || data.postId,
    licenceType: data.licenceType,
    status: data.status,
    grantedAt: data.grantedAt,
    revokedAt: data.revokedAt,
    downloadCount: data.downloadCount,
    lastDownloadedAt: data.lastDownloadedAt,
  });
}

function toPersistence(entity) {
  return {
    orderId: entity.orderId,
    buyerId: entity.buyerId,
    sellerId: entity.sellerId,
    postId: entity.postId,
    licenceType: entity.licenceType,
    status: entity.status,
    grantedAt: entity.grantedAt,
    revokedAt: entity.revokedAt,
    downloadCount: entity.downloadCount,
    lastDownloadedAt: entity.lastDownloadedAt,
  };
}

function toDTO(entity) {
  return entity ? { ...entity, _id: entity.id } : null;
}

module.exports = { toDomain, toPersistence, toDTO };
