const { Schema, model, models } = require("mongoose");

const ReportSchema = new Schema({
  targetType: {
    type: String,
    enum: ["post", "user"],
    required: true,
    index: true,
  },
  targetId: {
    type: Schema.Types.ObjectId,
    required: true,
    index: true,
  },
  reporterId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  reason: {
    type: String,
    enum: ["spam", "harassment", "inappropriate", "copyright", "other"],
    required: true,
  },
  details: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: "",
  },
  status: {
    type: String,
    enum: ["open", "resolved", "dismissed"],
    default: "open",
    index: true,
  },
  resolutionAction: {
    type: String,
    default: "",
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
  collection: "reports",
});

ReportSchema.index({ status: 1, createdAt: -1 });

module.exports = models.Report || model("Report", ReportSchema);
