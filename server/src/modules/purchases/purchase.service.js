const crypto = require("crypto");
const { env } = require("../../config/env");
const AppError = require("../../shared/errors/AppError");
const marketplaceModule = require("../marketplace");

async function createManualPurchase(postId, buyerId, idempotencyKey = "") {
  if (env.isProduction || !env.enableManualPurchases) {
    throw new AppError("Route not found", 404, "MANUAL_PURCHASES_DISABLED");
  }

  const effectiveIdempotencyKey = idempotencyKey || crypto
    .createHash("sha256")
    .update(`${buyerId}:${postId}:development_manual`)
    .digest("hex");

  const result = await marketplaceModule.createOrder({
    buyerId,
    postId,
    paymentProvider: "development_manual",
    idempotencyKey: effectiveIdempotencyKey,
  });

  if (result.order.status === "pending") {
    await marketplaceModule.markOrderPaymentProcessing(result.order.id);
    const paidOrder = await marketplaceModule.confirmPayment(result.order.id);
    await marketplaceModule.grantLicence(paidOrder.id);
  }

  const orders = await marketplaceModule.getBuyerOrders(buyerId);
  const order = orders.find((item) => item.orderId === result.order.id) || orders[0];
  return { purchase: order, existing: result.existing };
}

function listMyPurchases(userId) {
  return marketplaceModule.getBuyerOrders(userId);
}

function listMySales(userId) {
  return marketplaceModule.getSellerOrders(userId);
}

async function authorizeDownload(postId, userId) {
  const original = await marketplaceModule.authorizeOriginalDownload({ postId, userId });
  try {
    await marketplaceModule.recordDownload({ buyerId: userId, postId });
  } catch (error) {
    if (error.code !== "LICENCE_GRANT_NOT_FOUND" && error.code !== "LICENCE_REQUIRED") {
      throw error;
    }
  }
  return original;
}

module.exports = {
  createManualPurchase,
  listMyPurchases,
  listMySales,
  authorizeDownload,
};
