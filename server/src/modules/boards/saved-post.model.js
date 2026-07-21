const { Schema, model, models } = require("mongoose");

const SavedPostSchema = new Schema({
  boardId: {
    type: String,
    required: true,
  },
  postId: {
    type: String,
    required: true,
  },
  userId: {
    type: String,
    required: true,
  },
}, {
  timestamps: true,
  collection: "saved_posts",
});

SavedPostSchema.index({ boardId: 1, postId: 1, userId: 1 }, { unique: true });
SavedPostSchema.index({ userId: 1, createdAt: -1 });

const SavedPost = models.SavedPost || model("SavedPost", SavedPostSchema);

module.exports = SavedPost;
