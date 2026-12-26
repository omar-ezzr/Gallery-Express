const AppError = require("../../../../shared/errors/AppError");
const {
  orderRepository,
  webhookEventRepository,
  getPaymentGateway,
} = require("../dependencies");
const completeOrderPayment = require("./CompleteOrderPayment");
const cancelOrder = require("./CancelOrder");
const refundOrder = require("./RefundOrder");
const { toOrderSummary } = require("../queries/GetBuyerOrderSummary");

function extractOrderIdFromEvent(event) {
  return (
    event?.orderId
    || event?.data?.object?.metadata?.orderId
    || event?.data?.object?.client_reference_id
    || null
  );
}

function extractEventType(event) {
  return String(event?.type || event?.eventType || "").trim().toLowerCase();
}

function extractEventId(event) {
  return event?.id || event?.eventId || "";
}

async function handlePaymentWebhookEvent({ provider, rawBody, payload, signature }) {
  const gateway = getPaymentGateway(provider);
  if (!gateway) {
    throw new AppError(`Unsupported payment provider: ${provider}`, 400, "UNSUPPORTED_PAYMENT_PROVIDER");
  }

  const verification = gateway.verifyWebhookSignature({ rawBody, payload, signature });
  if (!verification.valid || !verification.event) {
    throw new AppError("Invalid payment webhook signature", 401, "INVALID_WEBHOOK_SIGNATURE");
  }

  const event = verification.event;
  const eventType = extractEventType(event);
  const eventId = extractEventId(event);
  const orderId = extractOrderIdFromEvent(event);

  if (!orderId) {
    throw new AppError("Webhook event is missing orderId", 400, "MISSING_ORDER_ID");
  }

  if (eventId) {
    const { isDuplicate } = await webhookEventRepository.recordIfNew({
      provider: gateway.provider,
      eventId,
      eventType,
      orderId,
    });
    if (isDuplicate) {
      const existingOrder = await orderRepository.findById(orderId);
      return {
        received: true,
        alreadyProcessed: true,
        ...(existingOrder ? toOrderSummary(existingOrder) : { orderId }),
      };
    }
  }

  if (["checkout.session.completed", "payment_intent.succeeded", "payment.succeeded", "checkout.completed"].includes(eventType)) {
    const result = await completeOrderPayment({ orderId });
    return {
      received: true,
      alreadyProcessed: result.alreadyPaid,
      ...result.summary,
      licenceGrantId: result.licenceGrant.id,
    };
  }

  if (["payment_intent.payment_failed", "payment.failed"].includes(eventType)) {
    const order = await orderRepository.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    }
    if (order.status === "pending") {
      order.transitionTo("payment_processing");
      order.transitionTo("failed");
      await orderRepository.save(order);
    } else if (order.status === "payment_processing") {
      order.transitionTo("failed");
      await orderRepository.save(order);
    }
    return {
      received: true,
      alreadyProcessed: false,
      ...toOrderSummary(order),
    };
  }

  if (["checkout.session.expired", "payment.cancelled"].includes(eventType)) {
    const order = await orderRepository.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    }
    if (order.status === "pending") {
      await cancelOrder(orderId);
    }
    const updated = await orderRepository.findById(orderId);
    return {
      received: true,
      alreadyProcessed: false,
      ...toOrderSummary(updated),
    };
  }

  if (["charge.refunded", "payment.refunded"].includes(eventType)) {
    const order = await orderRepository.findById(orderId);
    if (!order) {
      throw new AppError("Order not found", 404, "ORDER_NOT_FOUND");
    }
    if (order.status === "paid" || order.status === "licence_granted") {
      await refundOrder(orderId);
    }
    const updated = await orderRepository.findById(orderId);
    return {
      received: true,
      alreadyProcessed: false,
      ...toOrderSummary(updated),
    };
  }

  return {
    received: true,
    ignored: true,
    eventType,
    orderId,
  };
}

module.exports = handlePaymentWebhookEvent;
