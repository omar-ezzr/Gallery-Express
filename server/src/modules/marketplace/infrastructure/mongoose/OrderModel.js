const { Schema, model, models } = require("mongoose");

const OrderSchema = new Schema({
  legacyPurchaseId: {
    type: Schema.Types.ObjectId,
    index: true,
  },
  idempotencyKey: {
    type: String,
    trim: true,
    index: true,
  },
  buyerId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  sellerId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  postId: {
    type: Schema.Types.ObjectId,
    ref: "Post",
    required: true,
    index: true,
  },
  amountMinor: {
    type: Number,
    required: true,
    min: 0,
  },
  platformCommissionMinor: {
    type: Number,
    default: 0,
    min: 0,
  },
  sellerNetMinor: {
    type: Number,
    default: 0,
    min: 0,
  },
  payoutStatus: {
    type: String,
    enum: ["pending", "eligible", "paid", "reversed"],
    default: "pending",
    index: true,
  },
  currency: {
    type: String,
    required: true,
    maxlength: 3,
  },
  licenceType: {
    type: String,
    enum: ["personal", "commercial"],
    required: true,
  },
  status: {
    type: String,
    enum: ["pending", "payment_processing", "paid", "licence_granted", "failed", "cancelled", "refunded", "requires_review"],
    default: "pending",
  },
  paymentProvider: {
    type: String,
    default: "manual",
  },
  paymentReference: {
    type: String,
    default: "",
  },
  paidAt: Date,
  cancelledAt: Date,
  refundedAt: Date,
}, {
  timestamps: true,
  collection: "orders",
});

OrderSchema.index({ legacyPurchaseId: 1 }, { unique: true, sparse: true });
OrderSchema.index({ idempotencyKey: 1 }, { unique: true, sparse: true });
OrderSchema.index({ buyerId: 1, createdAt: -1 });
OrderSchema.index({ sellerId: 1, createdAt: -1 });
OrderSchema.index({ postId: 1, status: 1 });

module.exports = models.Order || model("Order", OrderSchema);
