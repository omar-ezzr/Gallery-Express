const { z, objectId, reactionType } = require("../../../../shared/validation/schemas");

const reactionParamsSchema = z.object({
  postId: objectId,
});

const reactionBodySchema = z.object({
  type: reactionType.default("like"),
});

module.exports = {
  reactionParamsSchema,
  reactionBodySchema,
};
