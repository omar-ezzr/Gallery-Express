const { Schema, model, models } = require("mongoose");

const PurchaseSchema = new Schema({
  buyerId: {
    type: String,
    required: true,
  },
  sellerId: {
    type: String,
    required: true,
  },
  postId: {
    type: String,
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  currency: {
    type: String,
    default: "MAD",
  },
  status: {
    type: String,
    enum: ["pending", "completed", "cancelled", "refunded"],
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
