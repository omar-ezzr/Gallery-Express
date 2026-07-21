const { z, objectId } = require("../../shared/validation/schemas");

const postIdParamsSchema = z.object({
  id: objectId,
});

const postIdOnlyParamsSchema = z.object({
  postId: objectId,
});

const listPostsQuerySchema = z.object({
  city: z.string().trim().min(1).max(30).optional(),
  search: z.string().trim().max(80).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
}).partial().transform((value) => ({
  city: value.city,
  search: value.search,
  page: value.page || 1,
  limit: value.limit || 12,
}));

const createPostBodySchema = z.object({
  name: z.string().trim().min(1, "name, description and articleImage are required").max(20),
  description: z.string().trim().min(1, "name, description and articleImage are required").max(255),
  isForSale: z.union([z.boolean(), z.enum(["true", "false"])]).default(false)
    .transform((value) => value === true || value === "true"),
  price: z.coerce.number().min(0, "price must be 0 or greater").default(0),
  currency: z.enum(["MAD"]).default("MAD"),
  licenseType: z.enum(["personal", "commercial"]).default("personal"),
}).superRefine((value, context) => {
  if (value.isForSale && value.price <= 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["price"],
      message: "price must be greater than 0 when a post is for sale",
    });
  }
});

module.exports = {
  postIdParamsSchema,
  postIdOnlyParamsSchema,
  listPostsQuerySchema,
  createPostBodySchema,
};
