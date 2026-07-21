const { z, objectId } = require("../../shared/validation/schemas");

const manualPurchaseBodySchema = z.object({
  postId: objectId,
});

const downloadParamsSchema = z.object({
  postId: objectId,
});

module.exports = {
  manualPurchaseBodySchema,
  downloadParamsSchema,
};
