const express = require("express");
const validate = require("../../shared/validation/validate");
const asyncHandler = require("../../shared/middleware/asyncHandler");
const authMiddleware = require("../../shared/middleware/authMiddleware");
const postController = require("./post.controller");
const { singleArticleImage } = require("./upload.middleware");
const {
  postIdParamsSchema,
  listPostsQuerySchema,
  createPostBodySchema,
} = require("./post.validation");

const router = express.Router({ caseSensitive: true });

function legacyCity(city) {
  return (req, res, next) => {
    req.city = city;
    return next();
  };
}

router.get("/Posts", asyncHandler(postController.listLegacyPosts));
router.get("/Rabat", legacyCity("Rabat"), asyncHandler(postController.listLegacyPosts));
router.get("/Casa", legacyCity("Casa"), asyncHandler(postController.listLegacyPosts));
router.get("/Marakkech", legacyCity("Marakkech"), asyncHandler(postController.listLegacyPosts));

router.get("/posts", validate({ query: listPostsQuerySchema }), asyncHandler(postController.listPosts));
router.get("/posts/:id", validate({ params: postIdParamsSchema }), asyncHandler(postController.getPost));

router.post(
  "/createPost",
  authMiddleware,
  singleArticleImage,
  validate({ body: createPostBodySchema }),
  asyncHandler(postController.createPost)
);

router.put("/updateLIKE/:id", validate({ params: postIdParamsSchema }), asyncHandler(postController.incrementLike));
router.put("/updateLIKEDecr/:id", validate({ params: postIdParamsSchema }), asyncHandler(postController.decrementLike));
router.put("/updateHeart/:id", validate({ params: postIdParamsSchema }), asyncHandler(postController.incrementHeart));
router.put("/updateHeartDecr/:id", validate({ params: postIdParamsSchema }), asyncHandler(postController.decrementHeart));

module.exports = router;
