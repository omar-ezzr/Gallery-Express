const socialModule = require("../../index");

async function blockUser(req, res) {
  const result = await socialModule.blockUser({
    blockerId: req.user.id,
    blockedUserId: req.params.userId,
  });
  return res.status(201).json(result);
}

async function unblockUser(req, res) {
  const result = await socialModule.unblockUser({
    blockerId: req.user.id,
    blockedUserId: req.params.userId,
  });
  return res.json(result);
}

async function listMyBlocks(req, res) {
  const blockedUserIds = await socialModule.getBlockedUserIds(req.user.id);
  return res.json({ blockedUserIds });
}

async function createReport(req, res) {
  const report = await socialModule.createReport({
    reporterId: req.user.id,
    ...req.body,
  });
  return res.status(201).json(report);
}

async function listReports(req, res) {
  const reports = await socialModule.listReports({
    status: req.query.status || undefined,
  });
  return res.json({ reports });
}

async function reviewReport(req, res) {
  const report = await socialModule.reviewReport({
    reportId: req.params.reportId,
    moderatorId: req.user.id,
    action: req.body.action,
    resolutionNote: req.body.resolutionNote,
  });
  return res.json(report);
}

async function moderatePostStatus(req, res) {
  const post = await socialModule.moderatePostStatus({
    postId: req.params.postId,
    status: req.body.status,
    moderatorId: req.user.id,
    reason: req.body.reason,
  });
  return res.json(post);
}

async function moderateUserStatus(req, res) {
  const user = await socialModule.moderateUserAccountStatus({
    userId: req.params.userId,
    accountStatus: req.body.accountStatus,
    moderatorId: req.user.id,
    reason: req.body.reason,
  });
  return res.json(user);
}

async function submitTakedown(req, res) {
  const takedown = await socialModule.submitTakedownRequest({
    ...req.body,
    claimantUserId: req.user?.id || null,
  });
  return res.status(201).json(takedown);
}

async function listTakedowns(req, res) {
  const takedowns = await socialModule.listTakedownRequests({
    status: req.query.status || undefined,
  });
  return res.json({ takedowns });
}

async function reviewTakedown(req, res) {
  const takedown = await socialModule.reviewTakedownRequest({
    takedownId: req.params.takedownId,
    moderatorId: req.user.id,
    decision: req.body.decision,
    resolutionNote: req.body.resolutionNote,
  });
  return res.json(takedown);
}

async function listAuditLogs(req, res) {
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit || "50", 10), 1), 200);
  const logs = await socialModule.listAuditLogs({ limit });
  return res.json({ logs });
}

module.exports = {
  blockUser,
  unblockUser,
  listMyBlocks,
  createReport,
  listReports,
  reviewReport,
  moderatePostStatus,
  moderateUserStatus,
  submitTakedown,
  listTakedowns,
  reviewTakedown,
  listAuditLogs,
};
