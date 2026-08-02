const identity = require("../identity");

/**
 * @deprecated Compatibility adapter.
 * Canonical behavior lives in the Identity application layer.
 */

module.exports = {
  findPublicById: identity.getUserById,
  findPublicByIds: identity.getUsersByIds,
  findPublicByUsernameRegex: identity.getUsersByUsernameSearch,
};
