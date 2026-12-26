const PaymentWebhookEvent = require("../PaymentWebhookEventModel");

class MongoPaymentWebhookEventRepository {
  async recordIfNew({ provider, eventId, eventType, orderId = null }) {
    if (!eventId) {
      return { isDuplicate: false };
    }
    try {
      await PaymentWebhookEvent.create({
        provider,
        eventId,
        eventType,
        orderId,
      });
      return { isDuplicate: false };
    } catch (error) {
      if (error.code === 11000) {
        return { isDuplicate: true };
      }
      throw error;
    }
  }
}

module.exports = MongoPaymentWebhookEventRepository;
