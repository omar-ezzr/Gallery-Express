const { Schema, model, models } = require("mongoose");

const FollowSchema = new Schema({
  followerId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  followingId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
  collection: "follows",
});

FollowSchema.index({ followerId: 1, followingId: 1 }, { unique: true });

module.exports = models.Follow || model("Follow", FollowSchema);
