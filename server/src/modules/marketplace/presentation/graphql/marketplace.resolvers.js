const { requireAuthenticatedUser } = require("../../../../shared/presentation/graphql/errors");

function normalizeOrder(order) {
  return {
    ...order,
    id: order.id || order.orderId || order._id?.toString?.() || order._id,
    buyerId: order.buyerId?.toString?.() || order.buyerId,
    sellerId: order.sellerId?.toString?.() || order.sellerId,
    postId: order.postId?.toString?.() || order.postId,
    amountMinor: order.amountMinor ?? Math.round((order.amount || 0) * 100),
    licenceType: order.licenceType || order.licenseType,
  };
}

module.exports = {
  Query: {
    myPurchases: async (_source, _args, context) => {
      const currentUser = requireAuthenticatedUser(context);
      const orders = await context.modules.marketplace.getBuyerOrders(currentUser.id);
      return orders.map(normalizeOrder);
    },
    mySales: async (_source, _args, context) => {
      const currentUser = requireAuthenticatedUser(context);
      const orders = await context.modules.marketplace.getSellerOrders(currentUser.id);
      return orders.map(normalizeOrder);
    },
  },
  Order: {
    id: (order) => order.id,
    post: (order, _args, context) => (
      order.post ? order.post : context.loaders.postById.load(order.postId)
    ),
    buyer: (order, _args, context) => context.loaders.userById.load(order.buyerId),
    seller: (order, _args, context) => context.loaders.userById.load(order.sellerId),
    money: (order) => ({
      amountMinor: order.amountMinor,
      currency: order.currency || "MAD",
    }),
    licenceType: (order) => order.licenceType || "personal",
    status: (order) => order.orderStatus || order.status,
    licenceGrant: (order, _args, context) => context.loaders.licenceGrantByOrderId.load(order.id),
    createdAt: (order) => order.createdAt,
    updatedAt: (order) => order.updatedAt,
  },
  LicenceGrant: {
    id: (grant) => grant.id,
    status: (grant) => grant.status,
    licenceType: (grant) => grant.licenceType,
    downloadCount: (grant) => grant.downloadCount || 0,
    grantedAt: (grant) => grant.grantedAt,
    lastDownloadedAt: (grant) => grant.lastDownloadedAt,
  },
};
