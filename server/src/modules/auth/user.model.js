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
    select: false,
  },
  passwordHash: {
    type: String,
    select: false,
  },
  role: {
    type: String,
    enum: ["user", "creator", "admin"],
    default: "user",
    index: true,
  },
  accountStatus: {
    type: String,
    enum: ["active", "suspended", "disabled"],
    default: "active",
    index: true,
  },
  displayName: {
    type: String,
    trim: true,
    maxlength: 80,
    default: "",
  },
  avatarUrl: {
    type: String,
    trim: true,
    maxlength: 500,
    default: "",
  },
  bio: {
    type: String,
    trim: true,
    maxlength: 500,
    default: "",
  },
  instagramUsername: {
    type: String,
    trim: true,
    maxlength: 30,
    default: "",
  },
}, {
  timestamps: true,
  collection: "admins",
});

UserSchema.pre("validate", function requirePasswordHash(next) {
  if (this.isNew && !this.passwordHash && !this.password) {
    return next(new Error("passwordHash is required"));
  }
  return next();
});

module.exports = models.User || model("User", UserSchema);
