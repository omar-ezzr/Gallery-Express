const { Schema, model, models } = require("mongoose");

const PurchaseSchema = new Schema({
  buyerId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  sellerId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  postId: {
    type: Schema.Types.ObjectId,
    ref: "Post",
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  amountMinor: {
    type: Number,
    min: 0,
  },
  currency: {
    type: String,
    default: "MAD",
  },
  status: {
    type: String,
    enum: ["pending", "payment_processing", "paid", "licence_granted", "completed", "failed", "cancelled", "refunded", "requires_review"],
    default: "pending",
  },
  paymentProvider: {
    type: String,
    default: "manual",
  },
  paymentReference: {
    type: String,
  },
  licenseType: {
    type: String,
    enum: ["personal", "commercial"],
    default: "personal",
  },
  downloadedAt: {
    type: Date,
  },
  paidAt: {
    type: Date,
  },
}, {
  timestamps: true,
  collection: "purchases",
});

PurchaseSchema.index({ buyerId: 1, createdAt: -1 });
PurchaseSchema.index({ sellerId: 1, createdAt: -1 });
PurchaseSchema.index({ postId: 1 });
PurchaseSchema.index({ status: 1 });
PurchaseSchema.index({ buyerId: 1, postId: 1, status: 1 });

const Purchase = models.Purchase || model("Purchase", PurchaseSchema);

module.exports = Purchase;
