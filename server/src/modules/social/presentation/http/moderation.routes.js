const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const optionalAuthMiddleware = require("../../../../shared/middleware/optionalAuthMiddleware");
const requireRole = require("../../../../shared/middleware/requireRoleMiddleware");
const { socialBoardWriteRateLimiter } = require("../../../../shared/middleware/rateLimiters");
const moderationController = require("./moderation.controller");
const {
  blockParamsSchema,
  createReportBodySchema,
  reportParamsSchema,
  reviewReportBodySchema,
  moderatePostParamsSchema,
  moderatePostBodySchema,
  moderateUserParamsSchema,
  moderateUserBodySchema,
  submitTakedownBodySchema,
  takedownParamsSchema,
  reviewTakedownBodySchema,
} = require("./moderation.validation");

const router = express.Router({ caseSensitive: true });
const moderatorGuard = requireRole("moderator", "admin");
const adminGuard = requireRole("admin");

router.post(
  "/blocks/:userId",
  authMiddleware,
  socialBoardWriteRateLimiter,
  validate({ params: blockParamsSchema }),
  asyncHandler(moderationController.blockUser)
);
router.delete(
  "/blocks/:userId",
  authMiddleware,
  socialBoardWriteRateLimiter,
  validate({ params: blockParamsSchema }),
  asyncHandler(moderationController.unblockUser)
);
router.get("/blocks/mine", authMiddleware, asyncHandler(moderationController.listMyBlocks));

router.post(
  "/reports",
  authMiddleware,
  socialBoardWriteRateLimiter,
  validate({ body: createReportBodySchema }),
  asyncHandler(moderationController.createReport)
);

router.post(
  "/takedowns",
  optionalAuthMiddleware,
  socialBoardWriteRateLimiter,
  validate({ body: submitTakedownBodySchema }),
  asyncHandler(moderationController.submitTakedown)
);

router.get("/moderation/reports", authMiddleware, moderatorGuard, asyncHandler(moderationController.listReports));
router.patch(
  "/moderation/reports/:reportId",
  authMiddleware,
  moderatorGuard,
  validate({ params: reportParamsSchema, body: reviewReportBodySchema }),
  asyncHandler(moderationController.reviewReport)
);
router.patch(
  "/moderation/posts/:postId/status",
  authMiddleware,
  moderatorGuard,
  validate({ params: moderatePostParamsSchema, body: moderatePostBodySchema }),
  asyncHandler(moderationController.moderatePostStatus)
);
router.patch(
  "/moderation/users/:userId/status",
  authMiddleware,
  moderatorGuard,
  validate({ params: moderateUserParamsSchema, body: moderateUserBodySchema }),
  asyncHandler(moderationController.moderateUserStatus)
);
router.get("/moderation/takedowns", authMiddleware, adminGuard, asyncHandler(moderationController.listTakedowns));
router.patch(
  "/moderation/takedowns/:takedownId",
  authMiddleware,
  adminGuard,
  validate({ params: takedownParamsSchema, body: reviewTakedownBodySchema }),
  asyncHandler(moderationController.reviewTakedown)
);
router.get("/moderation/audit-logs", authMiddleware, moderatorGuard, asyncHandler(moderationController.listAuditLogs));

module.exports = router;
