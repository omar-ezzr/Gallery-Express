const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const marketplaceController = require("./marketplace.controller");
const {
  manualPurchaseBodySchema,
  downloadParamsSchema,
} = require("./marketplace.validation");

const router = express.Router({ caseSensitive: true });

router.post(
  "/marketplace/purchases/manual",
  authMiddleware,
  validate({ body: manualPurchaseBodySchema }),
  asyncHandler(marketplaceController.createManualPurchase)
);
router.get("/marketplace/purchases/mine", authMiddleware, asyncHandler(marketplaceController.listMyPurchases));
router.get("/marketplace/sales/mine", authMiddleware, asyncHandler(marketplaceController.listMySales));
router.get(
  "/marketplace/download/:postId",
  authMiddleware,
  validate({ params: downloadParamsSchema }),
  asyncHandler(marketplaceController.downloadOriginal)
);

module.exports = router;
