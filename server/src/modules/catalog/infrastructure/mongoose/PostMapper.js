function toDomain(document) {
  if (!document) {
    return null;
  }

  const data = document.toObject ? document.toObject() : document;
  return {
    id: data._id?.toString?.() || data._id,
    title: data.title,
    city: data.city || data.name,
    description: data.description,
    category: data.category,
    tags: data.tags || [],
    previewImagePath: data.previewImagePath || data.articleImage,
    ownerId: data.ownerId?.toString?.() || data.userID,
    reactionCount: data.reactionCount || 0,
    price: data.price || 0,
    currency: data.currency || "MAD",
    isForSale: Boolean(data.isForSale),
    licenseType: data.licenseType || "personal",
    status: data.status || "published",
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

function toPersistence(entity) {
  return {
    title: entity.title,
    city: entity.city,
    description: entity.description,
    category: entity.category,
    tags: entity.tags,
    articleImage: entity.previewImagePath,
    previewImagePath: entity.previewImagePath,
    originalFilePath: entity.originalFilePath,
    ownerId: entity.ownerId,
    reactionCount: entity.reactionCount,
    price: entity.price,
    currency: entity.currency,
    isForSale: entity.isForSale,
    licenseType: entity.licenseType,
    status: entity.status,
  };
}

function toDTO(entity) {
  return entity ? { ...entity, _id: entity.id } : null;
}

module.exports = { toDomain, toPersistence, toDTO };
