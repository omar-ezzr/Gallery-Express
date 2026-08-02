const { z, objectId } = require("../../../../shared/validation/schemas");

const boardIdParamsSchema = z.object({
  id: objectId,
});

const savePostParamsSchema = z.object({
  boardId: objectId,
  postId: objectId,
});

const createBoardBodySchema = z.object({
  title: z.string().trim().min(1, "Board title is required").max(80, "Board title must be 80 characters or less"),
  description: z.string().trim().max(255, "Board description must be 255 characters or less").optional().default(""),
  visibility: z.enum(["public", "private"], {
    message: "visibility must be public or private",
  }).default("public"),
}).strict();

const updateBoardBodySchema = z.object({
  title: z.string().trim().min(1, "Board title cannot be empty").max(80, "Board title must be 80 characters or less").optional(),
  description: z.string().trim().max(255, "Board description must be 255 characters or less").optional(),
  visibility: z.enum(["public", "private"], {
    message: "visibility must be public or private",
  }).optional(),
}).strict();

module.exports = {
  boardIdParamsSchema,
  savePostParamsSchema,
  createBoardBodySchema,
  updateBoardBodySchema,
};
