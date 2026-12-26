const AppError = require("../../../../shared/errors/AppError");
const { env } = require("../../../../config/env");
const Money = require("../../domain/Money");
const { Order } = require("../../domain/Order");
const { orderRepository } = require("../dependencies");
const catalogModule = require("../../../catalog");

function idsEqual(left, right) {
  return (left?.toString?.() || left) === (right?.toString?.() || right);
}

async function createOrder({ buyerId, postId, paymentProvider = "development_manual", paymentReference = "", idempotencyKey = "" }) {
  const post = await catalogModule.getDownloadAssetMetadata(postId);
  if (!post) {
    throw new AppError("Post not found", 404, "POST_NOT_FOUND");
  }

  if (!post.isForSale) {
    throw new AppError("This post is not for sale", 400, "POST_NOT_FOR_SALE");
  }

  if (idsEqual(post.ownerId, buyerId)) {
    throw new AppError("You cannot buy your own post", 400, "SELLER_CANNOT_BUY_OWN_POST");
  }

  if (idempotencyKey) {
    const existing = await orderRepository.findByIdempotencyKey(idempotencyKey);
    if (existing) {
      return { order: existing, existing: true };
    }
  }

  const money = Money.fromMajor(post.price, post.currency || "MAD");
  const commissionBps = Number.isInteger(env.platformCommissionBps) ? env.platformCommissionBps : 1500;
  const platformCommissionMinor = Math.round((money.amountMinor * commissionBps) / 10000);
  const sellerNetMinor = Math.max(0, money.amountMinor - platformCommissionMinor);

  const order = new Order({
    buyerId,
    sellerId: post.ownerId,
    postId,
    amountMinor: money.amountMinor,
    platformCommissionMinor,
    sellerNetMinor,
    payoutStatus: "pending",
    currency: money.currency,
    licenceType: post.licenseType || "personal",
    status: "pending",
    paymentProvider,
    paymentReference,
    idempotencyKey,
  });

  return { order: await orderRepository.create(order), existing: false };
}

module.exports = createOrder;
