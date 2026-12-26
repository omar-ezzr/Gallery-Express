const AppError = require("../../../../shared/errors/AppError");
const { orderRepository, licenceGrantRepository } = require("../dependencies");
const { LICENCE_TERMS } = require("../marketplace.dto");
const catalogModule = require("../../../catalog");

function idsEqual(left, right) {
  return (left?.toString?.() || left) === (right?.toString?.() || right);
}

async function getOrderInvoice({ orderId, requesterId, requesterRole = "user" }) {
  const order = await orderRepository.findById(orderId);
  if (!order) {
    throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
  }

  const isAuthorized = (
    requesterRole === "admin"
    || idsEqual(order.buyerId, requesterId)
    || idsEqual(order.sellerId, requesterId)
  );
  if (!isAuthorized) {
    throw new AppError("You do not have access to this invoice", 403, "INVOICE_ACCESS_DENIED");
  }

  const [post, grant] = await Promise.all([
    catalogModule.getPostById(order.postId),
    licenceGrantRepository.findByOrderId(order.id),
  ]);

  const licenceType = order.licenceType || "personal";
  const commissionMinor = order.platformCommissionMinor ?? 0;
  const sellerNetMinor = order.sellerNetMinor ?? Math.max(0, order.amountMinor - commissionMinor);

  return {
    invoiceNumber: `SG-INV-${String(order.id).slice(-8).toUpperCase()}`,
    orderId: order.id,
    status: order.status,
    issuedAt: order.paidAt || order.createdAt || new Date(),
    grossAmountMinor: order.amountMinor,
    platformCommissionMinor: commissionMinor,
    sellerNetMinor,
    payoutStatus: order.payoutStatus || "pending",
    currency: order.currency || "MAD",
    licenceType,
    licenceStatus: grant ? grant.status : "not_issued",
    licenceTerms: LICENCE_TERMS[licenceType] || LICENCE_TERMS.personal,
    post: post
      ? {
        id: post._id?.toString?.() || post.id,
        title: post.title || post.city || post.name || "Untitled photo",
        city: post.city || post.name || "",
      }
      : null,
  };
}

module.exports = getOrderInvoice;
