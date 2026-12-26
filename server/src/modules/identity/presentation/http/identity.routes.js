const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const optionalAuthMiddleware = require("../../../../shared/middleware/optionalAuthMiddleware");
const { authRateLimiter } = require("../../../../shared/middleware/rateLimiters");
const identityController = require("./identity.controller");
const { credentialsSchema, publicProfileParamsSchema, updateProfileBodySchema } = require("./identity.validation");

const router = express.Router({ caseSensitive: true });

router.post("/register", authRateLimiter, validate({ body: credentialsSchema }), asyncHandler(identityController.register));
router.post("/login", authRateLimiter, validate({ body: credentialsSchema }), asyncHandler(identityController.login));
router.get(
  "/users/:id/profile",
  optionalAuthMiddleware,
  validate({ params: publicProfileParamsSchema }),
  asyncHandler(identityController.getPublicProfile)
);
router.patch(
  "/users/me/profile",
  authMiddleware,
  validate({ body: updateProfileBodySchema }),
  asyncHandler(identityController.updateMyProfile)
);

module.exports = router;
