const express = require("express");
const validate = require("../../shared/validation/validate");
const asyncHandler = require("../../shared/middleware/asyncHandler");
const authMiddleware = require("../../shared/middleware/authMiddleware");
const purchaseController = require("./purchase.controller");
const {
  manualPurchaseBodySchema,
  downloadParamsSchema,
} = require("./purchase.validation");

const router = express.Router({ caseSensitive: true });

router.post(
  "/marketplace/purchases/manual",
  authMiddleware,
  validate({ body: manualPurchaseBodySchema }),
  asyncHandler(purchaseController.createManualPurchase)
);
router.get("/marketplace/purchases/mine", authMiddleware, asyncHandler(purchaseController.listMyPurchases));
router.get("/marketplace/sales/mine", authMiddleware, asyncHandler(purchaseController.listMySales));
router.get(
  "/marketplace/download/:postId",
  authMiddleware,
  validate({ params: downloadParamsSchema }),
  asyncHandler(purchaseController.downloadOriginal)
);

module.exports = router;
