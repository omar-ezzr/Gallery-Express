const { Schema, model, models } = require("mongoose");

const PostSchema = new Schema({
  name: {
    type: String,
    maxlength: 20,
  },
  description: {
    type: String,
    maxlength: 255,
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
  userID: {
    required: true,
    type: String,
  },
  LIKE: {
    type: Number,
    default: 0,
    min: 0,
  },
  Heart: {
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
    enum: ["draft", "published", "rejected"],
    default: "published",
  },
}, {
  timestamps: true,
  collection: "posts",
});

PostSchema.index({ name: 1 });
PostSchema.index({ createdAt: -1 });
PostSchema.index({ name: 1, createdAt: -1 });
PostSchema.index({ userID: 1 });

const Post = models.Post || model("Post", PostSchema);

module.exports = Post;
