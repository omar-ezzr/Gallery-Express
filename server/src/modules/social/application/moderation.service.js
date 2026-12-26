const AppError = require("../../../shared/errors/AppError");

function idsEqual(a, b) {
  return (a?.toString?.() || a) === (b?.toString?.() || b);
}

function createModerationService({ moderationRepository, catalogApi, identityApi }) {
  async function blockUser({ blockerId, blockedUserId }) {
    if (idsEqual(blockerId, blockedUserId)) {
      throw new AppError("You cannot block yourself", 400, "CANNOT_BLOCK_SELF");
    }

    const exists = await identityApi.userExists(blockedUserId);
    if (!exists) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }

    await moderationRepository.createBlock(blockerId, blockedUserId);
    return { blockedUserId: String(blockedUserId), blocked: true };
  }

  async function unblockUser({ blockerId, blockedUserId }) {
    await moderationRepository.deleteBlock(blockerId, blockedUserId);
    return { blockedUserId: String(blockedUserId), blocked: false };
  }

  function getBlockedUserIds(blockerId) {
    return moderationRepository.findBlockedUserIds(blockerId);
  }

  async function createReport({ reporterId, targetType, targetId, reason, details = "" }) {
    if (targetType === "post") {
      const post = await catalogApi.getPostById(targetId);
      if (!post) {
        throw new AppError("Post not found", 404, "POST_NOT_FOUND");
      }
    } else if (targetType === "user") {
      if (idsEqual(reporterId, targetId)) {
        throw new AppError("You cannot report yourself", 400, "CANNOT_REPORT_SELF");
      }
      const exists = await identityApi.userExists(targetId);
      if (!exists) {
        throw new AppError("User not found", 404, "USER_NOT_FOUND");
      }
    }

    const report = await moderationRepository.createReport({
      reporterId,
      targetType,
      targetId,
      reason,
      details,
    });
    return report.toObject ? report.toObject() : report;
  }

  function listReports({ status } = {}) {
    return moderationRepository.listReports({ status });
  }

  async function reviewReport({ reportId, moderatorId, action, resolutionNote = "" }) {
    const report = await moderationRepository.findReportById(reportId);
    if (!report) {
      throw new AppError("Report not found", 404, "REPORT_NOT_FOUND");
    }

    const targetId = report.targetId.toString();
    let nextReportStatus = "resolved";

    if (action === "dismiss") {
      nextReportStatus = "dismissed";
    } else if (action === "hide_post") {
      if (report.targetType !== "post") {
        throw new AppError("hide_post can only be applied to post reports", 400, "INVALID_MODERATION_ACTION");
      }
      await catalogApi.setPostModerationStatus(targetId, "hidden");
    } else if (action === "restore_post") {
      if (report.targetType !== "post") {
        throw new AppError("restore_post can only be applied to post reports", 400, "INVALID_MODERATION_ACTION");
      }
      await catalogApi.setPostModerationStatus(targetId, "published");
    } else if (action === "suspend_user") {
      const userToSuspend = report.targetType === "user"
        ? targetId
        : catalogApi.getPostOwnerId(await catalogApi.getPrivatePostById(targetId) || {});
      if (!userToSuspend) {
        throw new AppError("Target user not found", 404, "USER_NOT_FOUND");
      }
      await identityApi.setAccountStatus(userToSuspend, "suspended");
    } else if (action === "activate_user") {
      const userToActivate = report.targetType === "user"
        ? targetId
        : catalogApi.getPostOwnerId(await catalogApi.getPrivatePostById(targetId) || {});
      if (!userToActivate) {
        throw new AppError("Target user not found", 404, "USER_NOT_FOUND");
      }
      await identityApi.setAccountStatus(userToActivate, "active");
    }

    const updated = await moderationRepository.updateReport(reportId, {
      status: nextReportStatus,
      resolutionAction: action,
      resolutionNote,
      reviewedBy: moderatorId,
      reviewedAt: new Date(),
    });

    await moderationRepository.createAuditLog({
      actorId: moderatorId,
      action: `report:${action}`,
      targetType: "report",
      targetId: report._id,
      reason: resolutionNote || report.reason,
      metadata: {
        reportTargetType: report.targetType,
        reportTargetId: targetId,
      },
    });

    return updated;
  }

  async function moderatePostStatus({ postId, status, moderatorId, reason = "" }) {
    const updated = await catalogApi.setPostModerationStatus(postId, status);
    await moderationRepository.createAuditLog({
      actorId: moderatorId,
      action: `post:${status}`,
      targetType: "post",
      targetId: postId,
      reason,
      metadata: { status },
    });
    return updated;
  }

  async function moderateUserAccountStatus({ userId, accountStatus, moderatorId, reason = "" }) {
    if (idsEqual(userId, moderatorId) && accountStatus !== "active") {
      throw new AppError("Moderators cannot suspend their own account", 400, "CANNOT_SUSPEND_SELF");
    }

    const updated = await identityApi.setAccountStatus(userId, accountStatus);
    if (!updated) {
      throw new AppError("User not found", 404, "USER_NOT_FOUND");
    }

    await moderationRepository.createAuditLog({
      actorId: moderatorId,
      action: `user:${accountStatus}`,
      targetType: "user",
      targetId: userId,
      reason,
      metadata: { accountStatus },
    });
    return identityApi.sanitizeUser(updated);
  }

  async function submitTakedownRequest({
    postId,
    claimantName,
    claimantEmail,
    claimantUserId = null,
    workDescription,
    evidenceUrl = "",
  }) {
    const post = await catalogApi.getPrivatePostById(postId);
    if (!post) {
      throw new AppError("Post not found", 404, "POST_NOT_FOUND");
    }

    const requestDoc = await moderationRepository.createTakedownRequest({
      postId,
      claimantName,
      claimantEmail,
      claimantUserId,
      workDescription,
      evidenceUrl,
      status: "pending",
    });

    return requestDoc.toObject ? requestDoc.toObject() : requestDoc;
  }

  function listTakedownRequests({ status } = {}) {
    return moderationRepository.listTakedownRequests({ status });
  }

  async function reviewTakedownRequest({ takedownId, moderatorId, decision, resolutionNote = "" }) {
    const requestDoc = await moderationRepository.findTakedownRequestById(takedownId);
    if (!requestDoc) {
      throw new AppError("Takedown request not found", 404, "TAKEDOWN_NOT_FOUND");
    }

    const postId = requestDoc.postId.toString();
    const nextStatus = decision === "approve" ? "approved" : "rejected";

    if (decision === "approve") {
      await catalogApi.setPostModerationStatus(postId, "taken_down");
    }

    const updated = await moderationRepository.updateTakedownRequest(takedownId, {
      status: nextStatus,
      resolutionNote,
      reviewedBy: moderatorId,
      reviewedAt: new Date(),
    });

    await moderationRepository.createAuditLog({
      actorId: moderatorId,
      action: `takedown:${nextStatus}`,
      targetType: "takedown",
      targetId: requestDoc._id,
      reason: resolutionNote || requestDoc.workDescription.slice(0, 200),
      metadata: {
        postId,
        claimantEmail: requestDoc.claimantEmail,
      },
    });

    return updated;
  }

  function listAuditLogs({ limit = 50 } = {}) {
    return moderationRepository.listAuditLogs({ limit });
  }

  return {
    blockUser,
    unblockUser,
    getBlockedUserIds,
    createReport,
    listReports,
    reviewReport,
    moderatePostStatus,
    moderateUserAccountStatus,
    submitTakedownRequest,
    listTakedownRequests,
    reviewTakedownRequest,
    listAuditLogs,
  };
}

module.exports = createModerationService;
