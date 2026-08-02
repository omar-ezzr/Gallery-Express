const { Types } = require("mongoose");

const name = "005-migrate-purchases-to-orders";

function amountToMinor(amount) {
  return Math.round(Number(amount || 0) * 100);
}

function asObjectId(value) {
  if (value instanceof Types.ObjectId) {
    return value;
  }

  const text = String(value || "");
  return Types.ObjectId.isValid(text) ? new Types.ObjectId(text) : null;
}

async function up({ mongoose, dryRun = false }) {
  const purchases = mongoose.connection.collection("purchases");
  const orders = mongoose.connection.collection("orders");
  const licenceGrants = mongoose.connection.collection("licence_grants");

  if (!dryRun) {
    await orders.createIndex({ legacyPurchaseId: 1 }, { unique: true, sparse: true });
    await orders.createIndex({ buyerId: 1, createdAt: -1 });
    await orders.createIndex({ sellerId: 1, createdAt: -1 });
    await orders.createIndex({ postId: 1, status: 1 });
    await licenceGrants.createIndex({ orderId: 1 }, { unique: true });
    await licenceGrants.createIndex({ buyerId: 1, postId: 1, status: 1 });
  }

  const cursor = purchases.find({});
  let matchedCount = 0;
  let modifiedCount = 0;
  const invalidReferences = [];
  const manualReview = [];

  for await (const purchase of cursor) {
    matchedCount += 1;
    const buyerId = asObjectId(purchase.buyerId);
    const sellerId = asObjectId(purchase.sellerId);
    const postId = asObjectId(purchase.postId);

    if (!buyerId || !sellerId || !postId) {
      invalidReferences.push({ purchaseId: purchase._id.toString(), buyerId: purchase.buyerId, sellerId: purchase.sellerId, postId: purchase.postId });
      continue;
    }

    const legacyStatus = purchase.status || "pending";
    const hasVerifiedPayment = legacyStatus === "completed" && purchase.paymentProvider && purchase.paymentProvider !== "manual";
    const status = hasVerifiedPayment
      ? "licence_granted"
      : (legacyStatus === "completed" ? "requires_review" : legacyStatus);
    const paidAt = hasVerifiedPayment ? (purchase.paidAt || purchase.updatedAt || purchase.createdAt || new Date()) : null;

    if (!hasVerifiedPayment) {
      manualReview.push({ purchaseId: purchase._id.toString(), status: legacyStatus });
    }

    if (dryRun) {
      continue;
    }

    const orderDoc = {
      legacyPurchaseId: purchase._id,
      buyerId,
      sellerId,
      postId,
      amountMinor: purchase.amountMinor ?? amountToMinor(purchase.amount),
      currency: purchase.currency || "MAD",
      licenceType: purchase.licenseType || purchase.licenceType || "personal",
      status,
      paymentProvider: purchase.paymentProvider || "manual",
      paymentReference: purchase.paymentReference || "",
      paidAt,
      cancelledAt: legacyStatus === "cancelled" ? (purchase.updatedAt || new Date()) : null,
      refundedAt: legacyStatus === "refunded" ? (purchase.updatedAt || new Date()) : null,
      createdAt: purchase.createdAt || new Date(),
      updatedAt: purchase.updatedAt || new Date(),
    };

    const orderResult = await orders.updateOne(
      { legacyPurchaseId: purchase._id },
      { $setOnInsert: orderDoc },
      { upsert: true }
    );
    modifiedCount += orderResult.upsertedCount || 0;

    if (hasVerifiedPayment) {
      const order = await orders.findOne({ legacyPurchaseId: purchase._id });
      const grantResult = await licenceGrants.updateOne(
        { orderId: order._id },
        {
          $setOnInsert: {
            orderId: order._id,
            buyerId,
            sellerId,
            postId,
            licenceType: orderDoc.licenceType,
            status: "active",
            grantedAt: paidAt || new Date(),
            revokedAt: null,
            downloadCount: purchase.downloadedAt ? 1 : 0,
            lastDownloadedAt: purchase.downloadedAt || null,
            createdAt: purchase.createdAt || new Date(),
            updatedAt: purchase.updatedAt || new Date(),
          },
        },
        { upsert: true }
      );
      modifiedCount += grantResult.upsertedCount || 0;
    }
  }

  return {
    matchedCount,
    modifiedCount: dryRun ? 0 : modifiedCount,
    skippedCount: invalidReferences.length + manualReview.length,
    invalidReferences,
    manualReview,
  };
}

module.exports = { name, up };
