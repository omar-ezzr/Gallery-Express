const { z, objectId } = require("../../../../shared/validation/schemas");

const manualPurchaseBodySchema = z.object({
  postId: objectId,
  idempotencyKey: z.string().trim().min(8).max(120).regex(/^[A-Za-z0-9._:-]+$/).optional(),
});

const checkoutBodySchema = z.object({
  postId: objectId,
  idempotencyKey: z.string().trim().min(8).max(120).regex(/^[A-Za-z0-9._:-]+$/).optional(),
});

const orderIdParamsSchema = z.object({
  orderId: objectId,
});

const paymentWebhookBodySchema = z.object({
  orderId: objectId,
  eventType: z.enum(["payment.succeeded", "checkout.completed"]).default("payment.succeeded"),
});

const downloadParamsSchema = z.object({
  postId: objectId,
});

module.exports = {
  manualPurchaseBodySchema,
  checkoutBodySchema,
  orderIdParamsSchema,
  paymentWebhookBodySchema,
  downloadParamsSchema,
};
