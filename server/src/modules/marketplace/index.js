const createOrderUseCase = require("./application/commands/CreateOrder");
const createCheckoutSessionUseCase = require("./application/commands/CreateCheckoutSession");
const completeOrderPaymentUseCase = require("./application/commands/CompleteOrderPayment");
const handlePaymentWebhookEventUseCase = require("./application/commands/HandlePaymentWebhookEvent");
const markOrderPaymentProcessing = require("./application/commands/MarkOrderPaymentProcessing");
const confirmOrderPaymentUseCase = require("./application/commands/ConfirmOrderPayment");
const grantLicenceUseCase = require("./application/commands/GrantLicence");
const cancelOrderUseCase = require("./application/commands/CancelOrder");
const refundOrderUseCase = require("./application/commands/RefundOrder");
const recordDownloadUseCase = require("./application/commands/RecordDownload");
const getBuyerOrdersUseCase = require("./application/queries/GetBuyerOrders");
const getSellerOrdersUseCase = require("./application/queries/GetSellerOrders");
const getOrderById = require("./application/queries/GetOrderById");
const getBuyerOrderSummaryUseCase = require("./application/queries/GetBuyerOrderSummary");
const getOrderInvoiceUseCase = require("./application/queries/GetOrderInvoice");
const authorizeOriginalDownloadUseCase = require("./application/queries/AuthorizeOriginalDownload");
const { licenceGrantRepository, paymentGateway, getPaymentGateway } = require("./application/dependencies");

async function createOrder(input) {
  return createOrderUseCase(input);
}

async function confirmPayment(orderId, paidAt) {
  return confirmOrderPaymentUseCase(orderId, paidAt);
}

async function grantLicence(orderId, grantedAt) {
  return grantLicenceUseCase(orderId, grantedAt);
}

async function getBuyerOrders(buyerId) {
  return getBuyerOrdersUseCase(buyerId);
}

async function getSellerOrders(sellerId) {
  return getSellerOrdersUseCase(sellerId);
}

async function authorizeOriginalDownload(input) {
  return authorizeOriginalDownloadUseCase(input);
}

async function recordDownload(input) {
  return recordDownloadUseCase(input);
}

async function refundOrder(orderId, refundedAt) {
  return refundOrderUseCase(orderId, refundedAt);
}

async function cancelOrder(orderId, cancelledAt) {
  return cancelOrderUseCase(orderId, cancelledAt);
}

async function getPurchasedPostIdsForBuyer(buyerId, postIds) {
  const grants = await licenceGrantRepository.findActiveByBuyerAndPosts(buyerId, postIds);
  return grants.map((grant) => grant.postId.toString());
}

async function getLicenceGrantsByOrderIds(orderIds) {
  return licenceGrantRepository.findByOrderIds(orderIds);
}

function verifyPaymentWebhook(input) {
  return paymentGateway.verifyWebhookSignature(input);
}

module.exports = {
  createOrder,
  createCheckoutSession: createCheckoutSessionUseCase,
  completeOrderPayment: completeOrderPaymentUseCase,
  handlePaymentWebhookEvent: handlePaymentWebhookEventUseCase,
  verifyPaymentWebhook,
  paymentGateway,
  getPaymentGateway,
  markOrderPaymentProcessing,
  confirmPayment,
  grantLicence,
  getBuyerOrders,
  getSellerOrders,
  getOrderById,
  getBuyerOrderSummary: getBuyerOrderSummaryUseCase,
  getOrderInvoice: getOrderInvoiceUseCase,
  authorizeOriginalDownload,
  recordDownload,
  refundOrder,
  cancelOrder,
  getPurchasedPostIdsForBuyer,
  getLicenceGrantsByOrderIds,
};
