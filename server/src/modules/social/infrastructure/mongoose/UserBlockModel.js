const { Schema, model, models } = require("mongoose");

const UserBlockSchema = new Schema({
  blockerId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  blockedUserId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
}, {
  timestamps: true,
  collection: "user_blocks",
});

UserBlockSchema.index({ blockerId: 1, blockedUserId: 1 }, { unique: true });

module.exports = models.UserBlock || model("UserBlock", UserBlockSchema);
