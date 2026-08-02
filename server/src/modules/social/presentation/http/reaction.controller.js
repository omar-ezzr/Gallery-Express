const socialModule = require("../../index");

async function addReaction(req, res) {
  const result = await socialModule.addReaction(req.user.id, req.params.postId, req.body.type || "like");
  return res.json(result);
}

async function removeReaction(req, res) {
  const result = await socialModule.removeReaction(req.user.id, req.params.postId, req.body.type || "like");
  return res.json(result);
}

async function addLegacyReaction(req, res) {
  const result = await socialModule.addReaction(req.user.id, req.params.id, "like");
  return res.json(result);
}

async function removeLegacyReaction(req, res) {
  const result = await socialModule.removeReaction(req.user.id, req.params.id, "like");
  return res.json(result);
}

module.exports = {
  addReaction,
  removeReaction,
  addLegacyReaction,
  removeLegacyReaction,
};
