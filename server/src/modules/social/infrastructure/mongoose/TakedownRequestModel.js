const { Schema, model, models } = require("mongoose");

const TakedownRequestSchema = new Schema({
  postId: {
    type: Schema.Types.ObjectId,
    ref: "Post",
    required: true,
    index: true,
  },
  claimantName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120,
  },
  claimantEmail: {
    type: String,
    required: true,
    trim: true,
    lowercase: true,
    maxlength: 200,
  },
  claimantUserId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  workDescription: {
    type: String,
    required: true,
    trim: true,
    maxlength: 2000,
  },
  evidenceUrl: {
    type: String,
    trim: true,
    maxlength: 500,
    default: "",
  },
  status: {
    type: String,
    enum: ["pending", "approved", "rejected"],
    default: "pending",
    index: true,
  },
  resolutionNote: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: "",
  },
  reviewedBy: {
    type: Schema.Types.ObjectId,
    ref: "User",
    default: null,
  },
  reviewedAt: {
    type: Date,
    default: null,
  },
}, {
  timestamps: true,
  collection: "takedown_requests",
});

TakedownRequestSchema.index({ status: 1, createdAt: -1 });

module.exports = models.TakedownRequest || model("TakedownRequest", TakedownRequestSchema);
