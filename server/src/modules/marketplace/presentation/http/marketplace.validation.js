const { z, objectId } = require("../../../../shared/validation/schemas");

const manualPurchaseBodySchema = z.object({
  postId: objectId,
  idempotencyKey: z.string().trim().min(8).max(120).regex(/^[A-Za-z0-9._:-]+$/).optional(),
});

const downloadParamsSchema = z.object({
  postId: objectId,
});

module.exports = {
  manualPurchaseBodySchema,
  downloadParamsSchema,
};
