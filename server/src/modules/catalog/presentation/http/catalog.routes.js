const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const optionalAuthMiddleware = require("../../../../shared/middleware/optionalAuthMiddleware");
const catalogController = require("./catalog.controller");
const { singleArticleImage } = require("./upload.middleware");
const {
  postIdParamsSchema,
  listPostsQuerySchema,
  createPostBodySchema,
} = require("./catalog.validation");

const router = express.Router({ caseSensitive: true });

function legacyCity(city) {
  return (req, res, next) => {
    req.city = city;
    return next();
  };
}

router.get("/Posts", optionalAuthMiddleware, asyncHandler(catalogController.listLegacyPosts));
router.get("/Rabat", optionalAuthMiddleware, legacyCity("Rabat"), asyncHandler(catalogController.listLegacyPosts));
router.get("/Casa", optionalAuthMiddleware, legacyCity("Casa"), asyncHandler(catalogController.listLegacyPosts));
router.get("/Marakkech", optionalAuthMiddleware, legacyCity("Marakkech"), asyncHandler(catalogController.listLegacyPosts));

router.get("/posts", optionalAuthMiddleware, validate({ query: listPostsQuerySchema }), asyncHandler(catalogController.listPosts));
router.get("/posts/:id", optionalAuthMiddleware, validate({ params: postIdParamsSchema }), asyncHandler(catalogController.getPost));

router.post(
  "/createPost",
  authMiddleware,
  singleArticleImage,
  validate({ body: createPostBodySchema }),
  asyncHandler(catalogController.createPost)
);

module.exports = router;
