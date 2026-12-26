const { Schema, model, models } = require("mongoose");

const PaymentWebhookEventSchema = new Schema({
  provider: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
  },
  eventId: {
    type: String,
    required: true,
    trim: true,
  },
  eventType: {
    type: String,
    required: true,
    trim: true,
  },
  orderId: {
    type: Schema.Types.ObjectId,
    ref: "Order",
    default: null,
  },
  processedAt: {
    type: Date,
    default: Date.now,
  },
}, {
  timestamps: true,
  collection: "payment_webhook_events",
});

PaymentWebhookEventSchema.index({ provider: 1, eventId: 1 }, { unique: true });

module.exports = models.PaymentWebhookEvent || model("PaymentWebhookEvent", PaymentWebhookEventSchema);
