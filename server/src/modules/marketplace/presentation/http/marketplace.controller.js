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

async function handleProviderPaymentWebhook(req, res) {
  const provider = req.params.provider;
  const signature = req.headers["stripe-signature"]
    || req.headers["x-payment-signature"]
    || req.headers["x-webhook-signature"]
    || "";

  const result = await marketplaceModule.handlePaymentWebhookEvent({
    provider,
    rawBody: req.rawBody || "",
    payload: req.body,
    signature,
  });

  return res.json(result);
}

async function refundOrder(req, res) {
  const order = await marketplaceModule.refundOrder(req.params.orderId);
  return res.json({
    orderId: order.id,
    status: "REFUNDED",
    payoutStatus: order.payoutStatus,
    refundedAt: order.refundedAt,
  });
}

async function getOrderInvoice(req, res) {
  const invoice = await marketplaceModule.getOrderInvoice({
    orderId: req.params.orderId,
    requesterId: req.user.id,
    requesterRole: req.user.role || "user",
  });
  return res.json(invoice);
}

async function listMyPurchases(req, res) {
  const purchases = await marketplaceModule.getBuyerOrders(req.user.id);
  return res.json(purchases);
}

async function listMySales(req, res) {
  const sales = await marketplaceModule.getSellerOrders(req.user.id);
  return res.json(sales);
}

async function createCheckout(req, res) {
  const session = await marketplaceModule.createCheckoutSession({
    buyerId: req.user.id,
    postId: req.body.postId,
    idempotencyKey: req.body.idempotencyKey,
  });
  return res.status(201).json(session);
}

async function getOrderSummary(req, res) {
  const summary = await marketplaceModule.getBuyerOrderSummary({
    orderId: req.params.orderId,
    buyerId: req.user.id,
  });
  return res.json(summary);
}

async function confirmMockCheckoutPayment(req, res) {
  if (env.paymentProvider !== "mock") {
    throw new AppError("Route not found", 404, "MOCK_PAYMENT_DISABLED");
  }

  const result = await marketplaceModule.completeOrderPayment({
    orderId: req.params.orderId,
    buyerId: req.user.id,
  });

  return res.json({
    ...result.summary,
    licenceGrantId: result.licenceGrant.id,
    alreadyPaid: result.alreadyPaid,
  });
}

async function handlePaymentWebhook(req, res) {
  const signature = req.headers["x-payment-signature"] || req.headers["x-webhook-signature"] || "";
  const verification = marketplaceModule.verifyPaymentWebhook({
    payload: req.body,
    signature,
  });

  if (!verification.valid) {
    throw new AppError("Invalid payment webhook signature", 401, "INVALID_WEBHOOK_SIGNATURE");
  }

  const result = await marketplaceModule.completeOrderPayment({
    orderId: req.body.orderId,
  });

  return res.json({
    received: true,
    ...result.summary,
    licenceGrantId: result.licenceGrant.id,
    alreadyPaid: result.alreadyPaid,
  });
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
  createCheckout,
  getOrderSummary,
  confirmMockCheckoutPayment,
  handlePaymentWebhook,
  handleProviderPaymentWebhook,
  refundOrder,
  getOrderInvoice,
  listMyPurchases,
  listMySales,
  downloadOriginal,
};
