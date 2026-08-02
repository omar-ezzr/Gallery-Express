const express = require("express");
const validate = require("../../shared/validation/validate");
const asyncHandler = require("../../shared/middleware/asyncHandler");
const authMiddleware = require("../../shared/middleware/authMiddleware");
const authController = require("./auth.controller");
const optionalAuthMiddleware = require("../../shared/middleware/optionalAuthMiddleware");
const { credentialsSchema, publicProfileParamsSchema, updateProfileBodySchema } = require("./auth.validation");

const router = express.Router({ caseSensitive: true });

router.post("/register", validate({ body: credentialsSchema }), asyncHandler(authController.register));
router.post("/login", validate({ body: credentialsSchema }), asyncHandler(authController.login));
router.get(
  "/users/:id/profile",
  optionalAuthMiddleware,
  validate({ params: publicProfileParamsSchema }),
  asyncHandler(authController.getPublicProfile)
);
router.patch(
  "/users/me/profile",
  authMiddleware,
  validate({ body: updateProfileBodySchema }),
  asyncHandler(authController.updateMyProfile)
);

module.exports = router;
