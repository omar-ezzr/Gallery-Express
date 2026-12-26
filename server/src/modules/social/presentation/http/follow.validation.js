const { z, objectId } = require("../../../../shared/validation/schemas");

const followParamsSchema = z.object({
  userId: objectId,
});

const followingFeedQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

module.exports = {
  followParamsSchema,
  followingFeedQuerySchema,
};
