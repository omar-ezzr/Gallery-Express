const { env } = require("../../../config/env");
const MongoOrderRepository = require("../infrastructure/mongoose/repositories/MongoOrderRepository");
const MongoLicenceGrantRepository = require("../infrastructure/mongoose/repositories/MongoLicenceGrantRepository");
const MongoPaymentWebhookEventRepository = require("../infrastructure/mongoose/repositories/MongoPaymentWebhookEventRepository");
const MockPaymentGateway = require("../infrastructure/payment/MockPaymentGateway");
const StripePaymentGateway = require("../infrastructure/payment/StripePaymentGateway");

const orderRepository = new MongoOrderRepository();
const licenceGrantRepository = new MongoLicenceGrantRepository();
const webhookEventRepository = new MongoPaymentWebhookEventRepository();

const gateways = {
  mock: new MockPaymentGateway({
    webhookSecret: env.paymentWebhookSecret,
  }),
  stripe: new StripePaymentGateway({
    secretKey: env.stripeSecretKey,
    webhookSecret: env.stripeWebhookSecret,
    clientOrigin: env.clientOrigin,
  }),
};

function getPaymentGateway(providerName = env.paymentProvider) {
  const key = String(providerName || env.paymentProvider || "mock").trim().toLowerCase();
  return gateways[key] || null;
}

const paymentGateway = getPaymentGateway(env.paymentProvider) || gateways.mock;

module.exports = {
  orderRepository,
  licenceGrantRepository,
  webhookEventRepository,
  paymentGateway,
  getPaymentGateway,
};
