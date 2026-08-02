const AppError = require("../../../../shared/errors/AppError");

function normalizeInstagramUsername(value) {
  if (value === undefined || value === null) {
    return "";
  }

  const normalized = String(value).trim().replace(/^@+/, "");
  if (!normalized) {
    return "";
  }

  if (!/^[A-Za-z0-9._]{1,30}$/.test(normalized)) {
    throw new AppError("Instagram username may only contain letters, numbers, periods, and underscores", 400, "INVALID_INSTAGRAM_USERNAME");
  }

  return normalized;
}

function createUpdateMyProfile({ userRepository, sanitizeUser }) {
  return async function updateMyProfile(userId, data) {
    const user = await userRepository.findPublicById(userId);

    if (!user) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }

    const changes = {};
    ["displayName", "avatarUrl", "bio", "instagramUsername"].forEach((field) => {
      if (data[field] !== undefined) {
        changes[field] = field === "instagramUsername"
          ? normalizeInstagramUsername(data[field])
          : String(data[field] || "").trim();
      }
    });

    const updated = await userRepository.updateProfile(userId, changes);
    return sanitizeUser(updated);
  };
}

module.exports = {
  createUpdateMyProfile,
  normalizeInstagramUsername,
};
