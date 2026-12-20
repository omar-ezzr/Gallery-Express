const { z, objectId } = require("../../../../shared/validation/schemas");

const categories = ["Travel", "Nature", "Architecture", "Desert & Dunes", "Street", "Food", "Culture", "People", "Landscape", "Other"];

function normalizeTags(value) {
  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value !== "string") {
    return [];
  }

  return value.split(",");
}

const tagsSchema = z.preprocess(normalizeTags, z.array(
  z.string().trim().transform((tag) => tag.replace(/^#+/, "").toLowerCase()).pipe(
    z.string().min(1).max(32).regex(/^[a-z0-9._-]+$/, "tags may only contain letters, numbers, periods, underscores, and hyphens")
  )
).max(12)).default([]).transform((tags) => Array.from(new Set(tags)));

const postIdParamsSchema = z.object({
  id: objectId,
});

const listPostsQuerySchema = z.object({
  city: z.string().trim().min(1).max(60).optional(),
  search: z.string().trim().max(80).optional(),
  category: z.enum(categories).optional(),
  tags: z.string().trim().max(300).optional(),
  creator: z.string().trim().max(80).optional(),
  creatorId: objectId.optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
  sort: z.enum(["newest", "oldest", "mostFavorited", "mostLiked", "mostSaved"]).default("newest"),
}).partial().transform((value) => ({
  city: value.city,
  search: value.search,
  category: value.category,
  tags: value.tags,
  creator: value.creator,
  creatorId: value.creatorId,
  page: value.page || 1,
  limit: value.limit || 12,
  sort: value.sort === "mostLiked" ? "mostFavorited" : value.sort || "newest",
}));

const createPostBodySchema = z.object({
  title: z.string().trim().min(1, "title is required").max(120),
  city: z.string().trim().min(1, "city is required").max(60).optional(),
  name: z.string().trim().max(60).optional(),
  description: z.string().trim().min(1, "description is required").max(1000),
  category: z.enum(categories),
  tags: tagsSchema,
  isForSale: z.union([z.boolean(), z.enum(["true", "false"])]).default(false)
    .transform((value) => value === true || value === "true"),
  price: z.coerce.number().min(0, "price must be 0 or greater").default(0),
  currency: z.enum(["MAD"]).default("MAD"),
  licenseType: z.enum(["personal", "commercial"]).default("personal"),
}).superRefine((value, context) => {
  if (!value.city && !value.name) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["city"],
      message: "city is required",
    });
  }

  if (value.isForSale && value.price <= 0) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      path: ["price"],
      message: "price must be greater than 0 when a post is for sale",
    });
  }
}).transform((value) => ({
  ...value,
  city: value.city || value.name,
}));

module.exports = {
  postIdParamsSchema,
  listPostsQuerySchema,
  createPostBodySchema,
  categories,
  tagsSchema,
};
