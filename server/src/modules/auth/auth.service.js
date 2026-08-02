const identity = require("../identity");

/**
 * @deprecated Compatibility adapter.
 * Canonical behavior lives in the Identity application layer.
 */
async function register({ username, password }) {
  const result = await identity.registerUser({ username, password });
  return { message: result.message };
}

async function login({ username, password }) {
  const result = await identity.authenticateUser({ username, password });
  // TODO(Phase 3 cleanup): remove adminID after frontend clients have migrated to userId.
  return { ...result, adminID: result.userId };
}

function getPublicProfile(userId, viewerId = "") {
  return identity.getPublicProfile(userId, viewerId);
}

function updateMyProfile(userId, data) {
  return identity.updateMyProfile(userId, data);
}

module.exports = {
  register,
  login,
  getPublicProfile,
  updateMyProfile,
  normalizeInstagramUsername: identity.normalizeInstagramUsername,
  sanitizeUser: identity.sanitizeUser,
};
