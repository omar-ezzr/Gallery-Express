const AppError = require("../../../../shared/errors/AppError");
const { orderRepository } = require("../dependencies");
const catalogModule = require("../../../catalog");

function idsEqual(left, right) {
  return (left?.toString?.() || left) === (right?.toString?.() || right);
}

function toPublicOrderStatus(status) {
  switch (status) {
    case "pending":
    case "payment_processing":
      return "PENDING";
    case "paid":
    case "licence_granted":
      return "PAID";
    case "cancelled":
      return "CANCELLED";
    case "failed":
      return "FAILED";
    case "refunded":
      return "REFUNDED";
    default:
      return String(status || "PENDING").toUpperCase();
  }
}

function toOrderSummary(order, post = null) {
  const summary = {
    orderId: order.id,
    postId: order.postId?.toString?.() || order.postId,
    status: toPublicOrderStatus(order.status),
    amountCentimes: order.amountMinor,
    currency: order.currency,
  };

  if (post) {
    summary.post = {
      id: post._id?.toString?.() || post.id,
      title: post.title || post.city || post.name || "Untitled photo",
      city: post.city || post.name || "",
      previewImagePath: post.previewImagePath || post.articleImage || "",
    };
  }

  return summary;
}

async function getBuyerOrderSummary({ orderId, buyerId }) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  if (!idsEqual(order.buyerId, buyerId)) {
    throw new AppError("You do not have access to this order", 403, "ORDER_ACCESS_DENIED");
  }

  const post = await catalogModule.getPostById(order.postId);
  return toOrderSummary(order, post);
}

module.exports = getBuyerOrderSummary;
module.exports.toOrderSummary = toOrderSummary;
module.exports.toPublicOrderStatus = toPublicOrderStatus;
