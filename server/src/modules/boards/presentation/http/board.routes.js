const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const optionalAuthMiddleware = require("../../../../shared/middleware/optionalAuthMiddleware");
const { socialBoardWriteRateLimiter } = require("../../../../shared/middleware/rateLimiters");
const boardController = require("./board.controller");
const {
  boardIdParamsSchema,
  savePostParamsSchema,
  createBoardBodySchema,
  updateBoardBodySchema,
} = require("./board.validation");

const router = express.Router({ caseSensitive: true });

router.post("/boards", authMiddleware, socialBoardWriteRateLimiter, validate({ body: createBoardBodySchema }), asyncHandler(boardController.createBoard));
router.get("/boards/mine", authMiddleware, asyncHandler(boardController.listMyBoards));
router.get("/boards/:id", optionalAuthMiddleware, validate({ params: boardIdParamsSchema }), asyncHandler(boardController.getBoard));
router.put(
  "/boards/:id",
  authMiddleware,
  socialBoardWriteRateLimiter,
  validate({ params: boardIdParamsSchema, body: updateBoardBodySchema }),
  asyncHandler(boardController.updateBoard)
);
router.delete("/boards/:id", authMiddleware, socialBoardWriteRateLimiter, validate({ params: boardIdParamsSchema }), asyncHandler(boardController.deleteBoard));
router.post(
  "/boards/:boardId/save/:postId",
  authMiddleware,
  socialBoardWriteRateLimiter,
  validate({ params: savePostParamsSchema }),
  asyncHandler(boardController.savePost)
);
router.delete(
  "/boards/:boardId/save/:postId",
  authMiddleware,
  socialBoardWriteRateLimiter,
  validate({ params: savePostParamsSchema }),
  asyncHandler(boardController.removeSavedPost)
);

module.exports = router;
