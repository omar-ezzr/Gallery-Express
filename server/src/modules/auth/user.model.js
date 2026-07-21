const { Schema, model, models } = require("mongoose");

const UserSchema = new Schema({
  username: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    lowercase: true,
    maxlength: 80,
  },
  password: {
    type: String,
    required: true,
    select: false,
  },
}, {
  timestamps: true,
  collection: "admins",
});

UserSchema.index({ username: 1 }, { unique: true });

const User = models.User || model("User", UserSchema);

module.exports = User;
