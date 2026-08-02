const { Schema, model, models } = require("mongoose");

const BoardSchema = new Schema({
  title: {
    type: String,
    required: true,
    maxlength: 80,
  },
  description: {
    type: String,
    maxlength: 255,
  },
  ownerId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  visibility: {
    type: String,
    enum: ["public", "private"],
    default: "public",
  },
  coverPostId: {
    type: Schema.Types.ObjectId,
    ref: "Post",
    default: null,
  },
}, {
  timestamps: true,
  collection: "boards",
});

BoardSchema.index({ ownerId: 1, createdAt: -1 });
BoardSchema.index({ visibility: 1, createdAt: -1 });
BoardSchema.index({ ownerId: 1, visibility: 1, createdAt: -1 });

const Board = models.Board || model("Board", BoardSchema);

module.exports = Board;
