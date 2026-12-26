const { Schema, model, models } = require("mongoose");

const PostSchema = new Schema({
  title: {
    type: String,
    trim: true,
    maxlength: 120,
  },
  city: {
    type: String,
    required: true,
    trim: true,
    maxlength: 60,
    index: true,
  },
  // TODO(Phase 3 cleanup): remove name after 001-migrate-post-name-to-city is verified.
  name: {
    type: String,
    trim: true,
    maxlength: 60,
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000,
  },
  category: {
    type: String,
    trim: true,
    maxlength: 40,
  },
  tags: {
    type: [String],
    default: [],
  },
  articleImage: {
    type: String,
    required: true,
  },
  previewImagePath: {
    type: String,
  },
  originalFilePath: {
    type: String,
    select: false,
  },
  // TODO(Phase 3 cleanup): remove userID after 002-migrate-post-userID-to-ownerId is verified.
  userID: {
    type: String,
  },
  ownerId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  heartCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  legacyReactionCount: {
    type: Number,
    default: 0,
    min: 0,
  },
  price: {
    type: Number,
    default: 0,
    min: 0,
  },
  currency: {
    type: String,
    default: "MAD",
  },
  isForSale: {
    type: Boolean,
    default: false,
  },
  licenseType: {
    type: String,
    enum: ["personal", "commercial"],
    default: "personal",
  },
  status: {
    type: String,
    enum: ["draft", "published", "hidden", "taken_down", "rejected"],
    default: "published",
    index: true,
  },
}, {
  timestamps: true,
  collection: "posts",
});

PostSchema.index({ name: 1 });
PostSchema.index({ city: 1 });
PostSchema.index({ category: 1 });
PostSchema.index({ tags: 1 });
PostSchema.index({ createdAt: -1 });
PostSchema.index({ city: 1, createdAt: -1 });
PostSchema.index({ category: 1, createdAt: -1 });
PostSchema.index({ userID: 1 });
PostSchema.index({ ownerId: 1, createdAt: -1 });
PostSchema.index({ heartCount: -1, createdAt: -1 });

module.exports = models.Post || model("Post", PostSchema);
