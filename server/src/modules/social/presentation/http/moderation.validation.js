const { z, objectId } = require("../../../../shared/validation/schemas");

const blockParamsSchema = z.object({
  userId: objectId,
});

const createReportBodySchema = z.object({
  targetType: z.enum(["post", "user"]),
  targetId: objectId,
  reason: z.enum(["spam", "harassment", "inappropriate", "copyright", "other"]),
  details: z.string().trim().max(1000).optional().default(""),
});

const reportParamsSchema = z.object({
  reportId: objectId,
});

const reviewReportBodySchema = z.object({
  action: z.enum(["dismiss", "hide_post", "restore_post", "suspend_user", "activate_user"]),
  resolutionNote: z.string().trim().max(1000).optional().default(""),
});

const moderatePostParamsSchema = z.object({
  postId: objectId,
});

const moderatePostBodySchema = z.object({
  status: z.enum(["published", "hidden", "taken_down"]),
  reason: z.string().trim().max(1000).optional().default(""),
});

const moderateUserParamsSchema = z.object({
  userId: objectId,
});

const moderateUserBodySchema = z.object({
  accountStatus: z.enum(["active", "suspended", "disabled"]),
  reason: z.string().trim().max(1000).optional().default(""),
});

const submitTakedownBodySchema = z.object({
  postId: objectId,
  claimantName: z.string().trim().min(2).max(120),
  claimantEmail: z.string().trim().email().max(200),
  workDescription: z.string().trim().min(10).max(2000),
  evidenceUrl: z.string().trim().url().max(500).optional().or(z.literal("")),
});

const takedownParamsSchema = z.object({
  takedownId: objectId,
});

const reviewTakedownBodySchema = z.object({
  decision: z.enum(["approve", "reject"]),
  resolutionNote: z.string().trim().max(1000).optional().default(""),
});

module.exports = {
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
};
