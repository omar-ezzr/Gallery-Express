const { Schema, model, models } = require("mongoose");

const ModerationAuditLogSchema = new Schema({
  actorId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  action: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80,
    index: true,
  },
  targetType: {
    type: String,
    enum: ["post", "user", "report", "takedown"],
    required: true,
  },
  targetId: {
    type: Schema.Types.ObjectId,
    required: true,
    index: true,
  },
  reason: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: "",
  },
  metadata: {
    type: Schema.Types.Mixed,
    default: {},
  },
}, {
  timestamps: { createdAt: true, updatedAt: false },
  collection: "moderation_audit_logs",
});

ModerationAuditLogSchema.index({ createdAt: -1 });

module.exports = models.ModerationAuditLog || model("ModerationAuditLog", ModerationAuditLogSchema);
