const createOrderUseCase = require("./application/commands/CreateOrder");
const markOrderPaymentProcessing = require("./application/commands/MarkOrderPaymentProcessing");
const confirmOrderPaymentUseCase = require("./application/commands/ConfirmOrderPayment");
const grantLicenceUseCase = require("./application/commands/GrantLicence");
const cancelOrderUseCase = require("./application/commands/CancelOrder");
const refundOrderUseCase = require("./application/commands/RefundOrder");
const recordDownloadUseCase = require("./application/commands/RecordDownload");
const getBuyerOrdersUseCase = require("./application/queries/GetBuyerOrders");
const getSellerOrdersUseCase = require("./application/queries/GetSellerOrders");
const getOrderById = require("./application/queries/GetOrderById");
const authorizeOriginalDownloadUseCase = require("./application/queries/AuthorizeOriginalDownload");
const { licenceGrantRepository } = require("./application/dependencies");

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

module.exports = {
  createOrder,
  markOrderPaymentProcessing,
  confirmPayment,
  grantLicence,
  getBuyerOrders,
  getSellerOrders,
  getOrderById,
  authorizeOriginalDownload,
  recordDownload,
  refundOrder,
  cancelOrder,
  getPurchasedPostIdsForBuyer,
  getLicenceGrantsByOrderIds,
};
