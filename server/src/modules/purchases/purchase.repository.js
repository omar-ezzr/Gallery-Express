const Purchase = require("./purchase.model");

function findCompletedPurchase(buyerId, postId) {
  return Purchase.findOne({ buyerId, postId, status: "completed" });
}

function createPurchase(data) {
  return Purchase.create(data);
}

function findPurchases(query) {
  return Purchase.find(query).sort({ createdAt: -1 });
}

module.exports = {
  findCompletedPurchase,
  createPurchase,
  findPurchases,
};
