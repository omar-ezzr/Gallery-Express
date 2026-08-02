function toDomain(document) {
  if (!document) {
    return null;
  }

  const data = document.toObject ? document.toObject() : document;
  return {
    id: data._id?.toString?.() || data._id,
    username: data.username,
    role: data.role || "user",
    accountStatus: data.accountStatus || "active",
    displayName: data.displayName || "",
    avatarUrl: data.avatarUrl || "",
    bio: data.bio || "",
    instagramUsername: data.instagramUsername || "",
    createdAt: data.createdAt,
    updatedAt: data.updatedAt,
  };
}

function toPersistence(entity) {
  return {
    username: entity.username,
    passwordHash: entity.passwordHash,
    role: entity.role,
    accountStatus: entity.accountStatus,
    displayName: entity.displayName,
    avatarUrl: entity.avatarUrl,
    bio: entity.bio,
    instagramUsername: entity.instagramUsername,
  };
}

function toDTO(entity) {
  if (!entity) {
    return null;
  }

  return { ...entity, _id: entity.id };
}

module.exports = { toDomain, toPersistence, toDTO };
