const { z, objectId } = require("../../../../shared/validation/schemas");

const reactionParamsSchema = z.object({
  postId: objectId,
});

module.exports = {
  reactionParamsSchema,
};
