const crypto = require("crypto");
const { env } = require("../../../../config/env");
const AppError = require("../../../../shared/errors/AppError");
const marketplaceModule = require("../../index");
const { downloadResponse } = require("./marketplace.dto");

async function createManualPurchase(req, res) {
  if (env.isProduction || !env.enableManualPurchases) {
    throw new AppError("Route not found", 404, "MANUAL_PURCHASES_DISABLED");
  }

  const idempotencyKey = req.body.idempotencyKey || crypto
    .createHash("sha256")
    .update(`${req.user.id}:${req.body.postId}:development_manual`)
    .digest("hex");

  const result = await marketplaceModule.createOrder({
    buyerId: req.user.id,
    postId: req.body.postId,
    paymentProvider: "development_manual",
    idempotencyKey,
  });

  if (result.order.status === "pending") {
    await marketplaceModule.markOrderPaymentProcessing(result.order.id);
    const paidOrder = await marketplaceModule.confirmPayment(result.order.id);
    await marketplaceModule.grantLicence(paidOrder.id);
  }

  const orders = await marketplaceModule.getBuyerOrders(req.user.id);
  const order = orders.find((item) => item.orderId === result.order.id) || orders[0];
  return res.status(result.existing ? 200 : 201).json(order);
}

async function listMyPurchases(req, res) {
  const purchases = await marketplaceModule.getBuyerOrders(req.user.id);
  return res.json(purchases);
}

async function listMySales(req, res) {
  const sales = await marketplaceModule.getSellerOrders(req.user.id);
  return res.json(sales);
}

async function downloadOriginal(req, res) {
  const original = await marketplaceModule.authorizeOriginalDownload({ postId: req.params.postId, userId: req.user.id });
  try {
    await marketplaceModule.recordDownload({ buyerId: req.user.id, postId: req.params.postId });
  } catch (error) {
    if (error.code !== "LICENCE_GRANT_NOT_FOUND" && error.code !== "LICENCE_REQUIRED") {
      throw error;
    }
  }
  return downloadResponse(res, original);
}

module.exports = {
  createManualPurchase,
  listMyPurchases,
  listMySales,
  downloadOriginal,
};
