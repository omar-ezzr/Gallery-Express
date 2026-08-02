const { Schema, model, models } = require("mongoose");

const SavedPostSchema = new Schema({
  boardId: {
    type: Schema.Types.ObjectId,
    ref: "Board",
    required: true,
  },
  postId: {
    type: Schema.Types.ObjectId,
    ref: "Post",
    required: true,
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
}, {
  timestamps: true,
  collection: "saved_posts",
});

SavedPostSchema.index({ boardId: 1, postId: 1 }, { unique: true });
SavedPostSchema.index({ userId: 1, postId: 1 });
SavedPostSchema.index({ boardId: 1, createdAt: -1 });
SavedPostSchema.index({ postId: 1 });

const SavedPost = models.SavedPost || model("SavedPost", SavedPostSchema);

module.exports = SavedPost;
