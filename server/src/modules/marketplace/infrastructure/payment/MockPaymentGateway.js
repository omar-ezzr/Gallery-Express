const crypto = require("crypto");
const PaymentGateway = require("../../domain/ports/PaymentGateway");

class MockPaymentGateway extends PaymentGateway {
  constructor({ webhookSecret } = {}) {
    super();
    this.webhookSecret = webhookSecret || "mock-webhook-secret";
  }

  get provider() {
    return "mock";
  }

  async createCheckoutSession({ orderId, amountCentimes, currency = "MAD" }) {
    const safeOrderId = String(orderId);
    return {
      provider: this.provider,
      sessionId: `mock_sess_${safeOrderId}`,
      checkoutUrl: `/checkout/${safeOrderId}`,
      amountCentimes,
      currency,
    };
  }

  signPayload(payload) {
    const serialized = typeof payload === "string" ? payload : JSON.stringify(payload || {});
    return crypto
      .createHmac("sha256", this.webhookSecret)
      .update(serialized)
      .digest("hex");
  }

  verifyWebhookSignature({ payload, signature }) {
    if (!signature || typeof signature !== "string") {
      return { valid: false, event: null };
    }

    const expected = this.signPayload(payload);
    const providedBuf = Buffer.from(signature.trim(), "utf8");
    const expectedBuf = Buffer.from(expected, "utf8");

    if (providedBuf.length !== expectedBuf.length) {
      return { valid: false, event: null };
    }

    const isValid = crypto.timingSafeEqual(providedBuf, expectedBuf);
    return {
      valid: isValid,
      event: isValid ? payload : null,
    };
  }
}

module.exports = MockPaymentGateway;
