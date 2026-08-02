const { Schema, model, models } = require("mongoose");

const ReactionSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
  },
  postId: {
    type: Schema.Types.ObjectId,
    ref: "Post",
    required: true,
  },
  type: {
    type: String,
    enum: ["like"],
    required: true,
  },
}, {
  timestamps: true,
  collection: "reactions",
});

ReactionSchema.index({ userId: 1, postId: 1, type: 1 }, { unique: true });
ReactionSchema.index({ postId: 1, type: 1, createdAt: -1 });

const Reaction = models.Reaction || model("Reaction", ReactionSchema);

module.exports = Reaction;
