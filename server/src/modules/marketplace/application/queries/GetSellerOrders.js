const { orderRepository } = require("../dependencies");
const catalogModule = require("../../../catalog");
const { toLegacyPurchaseDTO } = require("../marketplace.dto");

async function withPosts(orders) {
  const posts = await catalogModule.getPostsByIds(orders.map((order) => order.postId));
  const postsById = new Map(posts.map((post) => {
    const safePost = post.toObject ? post.toObject() : post;
    delete safePost.originalFilePath;
    return [safePost._id.toString(), safePost];
  }));
  return orders.map((order) => toLegacyPurchaseDTO(order, postsById.get(order.postId.toString()) || null));
}

async function getSellerOrders(sellerId) {
  return withPosts(await orderRepository.findSellerOrders(sellerId));
}

module.exports = getSellerOrders;
