const crypto = require("crypto");
const PaymentGateway = require("../../domain/ports/PaymentGateway");
const AppError = require("../../../../shared/errors/AppError");

const DEFAULT_TOLERANCE_SECONDS = 300;

function parseStripeSignatureHeader(header = "") {
  const parts = String(header).split(",").map((item) => item.trim());
  let timestamp = null;
  const signatures = [];

  for (const part of parts) {
    const [key, value] = part.split("=");
    if (key === "t" && value) {
      timestamp = Number.parseInt(value, 10);
    } else if (key === "v1" && value) {
      signatures.push(value);
    }
  }

  return { timestamp, signatures };
}

class StripePaymentGateway extends PaymentGateway {
  constructor({ secretKey = "", webhookSecret = "", clientOrigin = "http://localhost:3000" } = {}) {
    super();
    this.secretKey = secretKey;
    this.webhookSecret = webhookSecret;
    this.clientOrigin = clientOrigin.replace(/\/+$/, "");
  }

  get provider() {
    return "stripe";
  }

  async createCheckoutSession({ orderId, amountCentimes, currency = "MAD", postId }) {
    if (!this.secretKey) {
      throw new AppError("Stripe secret key is not configured", 503, "PAYMENT_PROVIDER_UNCONFIGURED");
    }

    const params = new URLSearchParams();
    params.append("mode", "payment");
    params.append("success_url", `${this.clientOrigin}/checkout/${orderId}?status=success`);
    params.append("cancel_url", `${this.clientOrigin}/checkout/${orderId}?status=cancelled`);
    params.append("client_reference_id", String(orderId));
    params.append("metadata[orderId]", String(orderId));
    if (postId) {
      params.append("metadata[postId]", String(postId));
    }
    params.append("line_items[0][price_data][currency]", String(currency).toLowerCase());
    params.append("line_items[0][price_data][unit_amount]", String(amountCentimes));
    params.append("line_items[0][price_data][product_data][name]", `SanpGallery Photo Licence (${orderId})`);
    params.append("line_items[0][quantity]", "1");

    const response = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${this.secretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": `checkout_${orderId}`,
      },
      body: params.toString(),
    });

    const data = await response.json();
    if (!response.ok || !data?.id || !data?.url) {
      throw new AppError(
        data?.error?.message || "Failed to create Stripe checkout session",
        502,
        "PAYMENT_PROVIDER_ERROR"
      );
    }

    return {
      provider: this.provider,
      sessionId: data.id,
      checkoutUrl: data.url,
      amountCentimes,
      currency,
    };
  }

  signRawPayload(rawBody, timestamp = Math.floor(Date.now() / 1000)) {
    const signedPayload = `${timestamp}.${rawBody}`;
    const digest = crypto
      .createHmac("sha256", this.webhookSecret)
      .update(signedPayload)
      .digest("hex");
    return `t=${timestamp},v1=${digest}`;
  }

  verifyWebhookSignature({ rawBody = "", payload = null, signature = "" }) {
    if (!this.webhookSecret || !signature || typeof signature !== "string") {
      return { valid: false, event: null };
    }

    const bodyText = typeof rawBody === "string" && rawBody.length > 0
      ? rawBody
      : JSON.stringify(payload || {});
    const { timestamp, signatures } = parseStripeSignatureHeader(signature);

    if (!Number.isFinite(timestamp) || signatures.length === 0) {
      return { valid: false, event: null };
    }

    const nowSeconds = Math.floor(Date.now() / 1000);
    if (Math.abs(nowSeconds - timestamp) > DEFAULT_TOLERANCE_SECONDS) {
      return { valid: false, event: null };
    }

    const expected = crypto
      .createHmac("sha256", this.webhookSecret)
      .update(`${timestamp}.${bodyText}`)
      .digest("hex");
    const expectedBuf = Buffer.from(expected, "utf8");

    const matched = signatures.some((sig) => {
      const providedBuf = Buffer.from(sig, "utf8");
      return providedBuf.length === expectedBuf.length && crypto.timingSafeEqual(providedBuf, expectedBuf);
    });

    if (!matched) {
      return { valid: false, event: null };
    }

    const parsedEvent = payload || JSON.parse(bodyText);
    return { valid: true, event: parsedEvent };
  }
}

module.exports = StripePaymentGateway;
