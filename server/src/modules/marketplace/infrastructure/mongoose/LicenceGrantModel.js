const { Schema, model, models } = require("mongoose");

const LicenceGrantSchema = new Schema({
  orderId: {
    type: Schema.Types.ObjectId,
    ref: "Order",
    required: true,
    unique: true,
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
  },
  postId: {
    type: Schema.Types.ObjectId,
    ref: "Post",
    required: true,
    index: true,
  },
  licenceType: {
    type: String,
    enum: ["personal", "commercial"],
    required: true,
  },
  status: {
    type: String,
    enum: ["active", "revoked", "refunded"],
    default: "active",
  },
  grantedAt: Date,
  revokedAt: Date,
  downloadCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  lastDownloadedAt: Date,
}, {
  timestamps: true,
  collection: "licence_grants",
});

LicenceGrantSchema.index({ buyerId: 1, postId: 1, status: 1 });
LicenceGrantSchema.index({ orderId: 1 }, { unique: true });

module.exports = models.LicenceGrant || model("LicenceGrant", LicenceGrantSchema);
