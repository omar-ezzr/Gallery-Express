const Purchase = require("./purchase.model");

// Deprecated compatibility repository. Runtime marketplace writes use Order and LicenceGrant.
function findCompletedPurchase(buyerId, postId) {
  return Purchase.findOne({ buyerId, postId, status: { $in: ["completed", "licence_granted"] } });
}

function findPurchases(query) {
  return Purchase.find(query).sort({ createdAt: -1 });
}

function findCompletedPurchasesForPosts(buyerId, postIds) {
  return Purchase.find({ buyerId, postId: { $in: postIds }, status: { $in: ["completed", "licence_granted"] } }).select("postId");
}

module.exports = {
  findCompletedPurchase,
  findPurchases,
  findCompletedPurchasesForPosts,
};
