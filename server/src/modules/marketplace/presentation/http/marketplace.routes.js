const express = require("express");
const validate = require("../../../../shared/validation/validate");
const asyncHandler = require("../../../../shared/middleware/asyncHandler");
const authMiddleware = require("../../../../shared/middleware/authMiddleware");
const requireRole = require("../../../../shared/middleware/requireRoleMiddleware");
const { uploadDownloadRateLimiter } = require("../../../../shared/middleware/rateLimiters");
const marketplaceController = require("./marketplace.controller");
const {
  manualPurchaseBodySchema,
  checkoutBodySchema,
  orderIdParamsSchema,
  paymentWebhookBodySchema,
  downloadParamsSchema,
} = require("./marketplace.validation");

const router = express.Router({ caseSensitive: true });

router.post(
  "/marketplace/checkout",
  authMiddleware,
  validate({ body: checkoutBodySchema }),
  asyncHandler(marketplaceController.createCheckout)
);
router.get(
  "/marketplace/orders/:orderId",
  authMiddleware,
  validate({ params: orderIdParamsSchema }),
  asyncHandler(marketplaceController.getOrderSummary)
);
router.get(
  "/marketplace/orders/:orderId/invoice",
  authMiddleware,
  validate({ params: orderIdParamsSchema }),
  asyncHandler(marketplaceController.getOrderInvoice)
);
router.post(
  "/marketplace/orders/:orderId/refund",
  authMiddleware,
  requireRole("admin"),
  validate({ params: orderIdParamsSchema }),
  asyncHandler(marketplaceController.refundOrder)
);
router.post(
  "/marketplace/checkout/:orderId/pay",
  authMiddleware,
  validate({ params: orderIdParamsSchema }),
  asyncHandler(marketplaceController.confirmMockCheckoutPayment)
);
router.post(
  "/marketplace/webhooks/payment",
  validate({ body: paymentWebhookBodySchema }),
  asyncHandler(marketplaceController.handlePaymentWebhook)
);
router.post(
  "/api/webhooks/payments/:provider",
  asyncHandler(marketplaceController.handleProviderPaymentWebhook)
);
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
  uploadDownloadRateLimiter,
  validate({ params: downloadParamsSchema }),
  asyncHandler(marketplaceController.downloadOriginal)
);

module.exports = router;
