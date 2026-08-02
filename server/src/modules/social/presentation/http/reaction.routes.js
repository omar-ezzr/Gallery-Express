const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const reactionController = require("./reaction.controller");
const { z, objectId } = require("../../../../shared/validation/schemas");
const { reactionParamsSchema, reactionBodySchema } = require("./reaction.validation");

const legacyReactionParamsSchema = z.object({
  id: objectId,
});

const router = express.Router({ caseSensitive: true });

router.put(
  "/reactions/:postId",
  authMiddleware,
  validate({ params: reactionParamsSchema, body: reactionBodySchema }),
  asyncHandler(reactionController.addReaction)
);

router.delete(
  "/reactions/:postId",
  authMiddleware,
  validate({ params: reactionParamsSchema, body: reactionBodySchema }),
  asyncHandler(reactionController.removeReaction)
);

router.put("/updateLIKE/:id", authMiddleware, validate({ params: legacyReactionParamsSchema }), asyncHandler(reactionController.addLegacyReaction));
router.put("/updateLIKEDecr/:id", authMiddleware, validate({ params: legacyReactionParamsSchema }), asyncHandler(reactionController.removeLegacyReaction));
router.put("/updateHeart/:id", authMiddleware, validate({ params: legacyReactionParamsSchema }), asyncHandler(reactionController.addLegacyReaction));
router.put("/updateHeartDecr/:id", authMiddleware, validate({ params: legacyReactionParamsSchema }), asyncHandler(reactionController.removeLegacyReaction));

module.exports = router;
