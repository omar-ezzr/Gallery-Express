const InvalidOrderTransitionError = require("./errors/InvalidOrderTransitionError");

const allowedTransitions = {
  pending: ["payment_processing", "cancelled"],
  payment_processing: ["paid", "failed"],
  paid: ["licence_granted", "refunded"],
  licence_granted: ["refunded"],
  failed: [],
  cancelled: [],
  refunded: [],
  requires_review: [],
};

class Order {
  constructor(data) {
    this.id = data.id;
    this.idempotencyKey = data.idempotencyKey || "";
    this.buyerId = data.buyerId;
    this.sellerId = data.sellerId;
    this.postId = data.postId;
    this.amountMinor = data.amountMinor;
    this.currency = data.currency;
    this.licenceType = data.licenceType;
    this.status = data.status || "pending";
    this.paymentProvider = data.paymentProvider || "manual";
    this.paymentReference = data.paymentReference || "";
    this.paidAt = data.paidAt || null;
    this.cancelledAt = data.cancelledAt || null;
    this.refundedAt = data.refundedAt || null;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }

  transitionTo(nextStatus, date = new Date()) {
    if (!allowedTransitions[this.status]?.includes(nextStatus)) {
      throw new InvalidOrderTransitionError(this.status, nextStatus);
    }

    this.status = nextStatus;
    if (nextStatus === "paid") {
      this.paidAt = date;
    }
    if (nextStatus === "cancelled") {
      this.cancelledAt = date;
    }
    if (nextStatus === "refunded") {
      this.refundedAt = date;
    }
    return this;
  }
}

module.exports = {
  Order,
  allowedTransitions,
};
