const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const optionalAuthMiddleware = require("../../../../shared/middleware/optionalAuthMiddleware");
const { socialBoardWriteRateLimiter } = require("../../../../shared/middleware/rateLimiters");
const followController = require("./follow.controller");
const { followParamsSchema, followingFeedQuerySchema } = require("./follow.validation");

const router = express.Router({ caseSensitive: true });

router.post(
  "/follows/:userId",
  authMiddleware,
  socialBoardWriteRateLimiter,
  validate({ params: followParamsSchema }),
  asyncHandler(followController.followUser)
);
router.delete(
  "/follows/:userId",
  authMiddleware,
  socialBoardWriteRateLimiter,
  validate({ params: followParamsSchema }),
  asyncHandler(followController.unfollowUser)
);
router.get(
  "/follows/:userId/stats",
  optionalAuthMiddleware,
  validate({ params: followParamsSchema }),
  asyncHandler(followController.getFollowStats)
);
router.get(
  "/feed/following",
  authMiddleware,
  validate({ query: followingFeedQuerySchema }),
  asyncHandler(followController.getFollowingFeed)
);

module.exports = router;
