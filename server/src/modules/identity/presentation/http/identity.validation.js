const { z, username, password, objectId } = require("../../../../shared/validation/schemas");

const credentialsSchema = z.object({
  username,
  password,
}).strict();

const publicProfileParamsSchema = z.object({
  id: objectId,
});

const updateProfileBodySchema = z.object({
  displayName: z.string().trim().max(80).optional(),
  avatarUrl: z.string().trim().max(500).optional(),
  bio: z.string().trim().max(500).optional(),
  instagramUsername: z.string().trim().max(32).optional(),
}).strict();

module.exports = {
  credentialsSchema,
  publicProfileParamsSchema,
  updateProfileBodySchema,
};
