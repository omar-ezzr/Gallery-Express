const social = require("./index");

/**
 * @deprecated Compatibility adapter.
 * Canonical behavior lives in the Social application layer.
 */

module.exports = {
  addReaction: social.addReaction,
  removeReaction: social.removeReaction,
  getReactionSummary: social.getReactionSummary,
};
