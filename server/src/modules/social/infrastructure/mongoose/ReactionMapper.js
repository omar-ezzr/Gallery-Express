function toDomain(document) {
  if (!document) {
    return null;
  }

  const data = document.toObject ? document.toObject() : document;
  return {
    id: data._id?.toString?.() || data._id,
    userId: data.userId?.toString?.() || data.userId,
    postId: data.postId?.toString?.() || data.postId,
    type: data.type,
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

function toPersistence(entity) {
  return {
    userId: entity.userId,
    postId: entity.postId,
    type: entity.type,
  };
}

function toDTO(entity) {
  return entity ? { ...entity, _id: entity.id } : null;
}

module.exports = { toDomain, toPersistence, toDTO };
