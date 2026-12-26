const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const optionalAuthMiddleware = require("../../../../shared/middleware/optionalAuthMiddleware");
const { uploadDownloadRateLimiter } = require("../../../../shared/middleware/rateLimiters");
const catalogController = require("./catalog.controller");
const { singleArticleImage } = require("./upload.middleware");
const {
  postIdParamsSchema,
  listPostsQuerySchema,
  createPostBodySchema,
} = require("./catalog.validation");

const router = express.Router({ caseSensitive: true });

router.get("/posts", optionalAuthMiddleware, validate({ query: listPostsQuerySchema }), asyncHandler(catalogController.listPosts));
router.get("/posts/:id", optionalAuthMiddleware, validate({ params: postIdParamsSchema }), asyncHandler(catalogController.getPost));

router.post(
  "/createPost",
  authMiddleware,
  uploadDownloadRateLimiter,
  singleArticleImage,
  validate({ body: createPostBodySchema }),
  asyncHandler(catalogController.createPost)
);

module.exports = router;
