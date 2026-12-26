const UserBlock = require("../UserBlockModel");
const Report = require("../ReportModel");
const TakedownRequest = require("../TakedownRequestModel");
const ModerationAuditLog = require("../ModerationAuditLogModel");

class MongoModerationRepository {
  async createBlock(blockerId, blockedUserId) {
    try {
      return await UserBlock.create({ blockerId, blockedUserId });
    } catch (error) {
      if (error.code === 11000) {
        return UserBlock.findOne({ blockerId, blockedUserId });
      }
      throw error;
    }
  }

  deleteBlock(blockerId, blockedUserId) {
    return UserBlock.findOneAndDelete({ blockerId, blockedUserId });
  }

  async findBlockedUserIds(blockerId) {
    if (!blockerId) {
      return [];
    }
    const docs = await UserBlock.find({ blockerId }).select("blockedUserId").lean();
    return docs.map((doc) => doc.blockedUserId.toString());
  }

  createReport(data) {
    return Report.create(data);
  }

  findReportById(reportId) {
    return Report.findById(reportId);
  }

  listReports({ status } = {}) {
    const query = status ? { status } : {};
    return Report.find(query).sort({ createdAt: -1 }).lean();
  }

  updateReport(reportId, updates) {
    return Report.findByIdAndUpdate(reportId, { $set: updates }, { new: true, runValidators: true }).lean();
  }

  createTakedownRequest(data) {
    return TakedownRequest.create(data);
  }

  findTakedownRequestById(takedownId) {
    return TakedownRequest.findById(takedownId);
  }

  listTakedownRequests({ status } = {}) {
    const query = status ? { status } : {};
    return TakedownRequest.find(query).sort({ createdAt: -1 }).lean();
  }

  updateTakedownRequest(takedownId, updates) {
    return TakedownRequest.findByIdAndUpdate(takedownId, { $set: updates }, { new: true, runValidators: true }).lean();
  }

  createAuditLog(data) {
    return ModerationAuditLog.create(data);
  }

  listAuditLogs({ limit = 50 } = {}) {
    return ModerationAuditLog.find({}).sort({ createdAt: -1 }).limit(limit).lean();
  }
}

module.exports = MongoModerationRepository;
