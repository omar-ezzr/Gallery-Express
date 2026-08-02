const AppError = require("../../../../shared/errors/AppError");
const { licenceGrantRepository } = require("../dependencies");

async function recordDownload({ buyerId, postId, downloadedAt = new Date() }) {
  const licenceGrant = await licenceGrantRepository.findActiveByBuyerAndPost(buyerId, postId);
  if (!licenceGrant) {
    throw new AppError("Active licence grant not found", 404, "LICENCE_GRANT_NOT_FOUND");
  }

  licenceGrant.downloadCount += 1;
  licenceGrant.lastDownloadedAt = downloadedAt;
  return licenceGrantRepository.save(licenceGrant);
}

module.exports = recordDownload;
