class PaymentGateway {
  get provider() {
    throw new Error("PaymentGateway.provider not implemented");
  }

  async createCheckoutSession(_input) {
    throw new Error("PaymentGateway.createCheckoutSession not implemented");
  }

  verifyWebhookSignature(_input) {
    throw new Error("PaymentGateway.verifyWebhookSignature not implemented");
  }
}

module.exports = PaymentGateway;
