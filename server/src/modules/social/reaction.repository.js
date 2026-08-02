const Reaction = require("./reaction.model");

function createReaction(data) {
  return Reaction.create(data);
}

function deleteReaction(query) {
  return Reaction.findOneAndDelete(query);
}

function countReactions(postId, type = "like") {
  return Reaction.countDocuments({ postId, type });
}

function findUserReaction(userId, postId, type = "like") {
  return Reaction.findOne({ userId, postId, type });
}

module.exports = {
  createReaction,
  deleteReaction,
  countReactions,
  findUserReaction,
};
