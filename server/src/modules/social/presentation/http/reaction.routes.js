const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const { socialBoardWriteRateLimiter } = require("../../../../shared/middleware/rateLimiters");
const reactionController = require("./reaction.controller");
const { reactionParamsSchema } = require("./reaction.validation");

const router = express.Router({ caseSensitive: true });

router.put(
  "/:postId/heart",
  authMiddleware,
  socialBoardWriteRateLimiter,
  validate({ params: reactionParamsSchema }),
  asyncHandler(reactionController.toggleHeart)
);

module.exports = {
  reactionRoutes: router,
};
