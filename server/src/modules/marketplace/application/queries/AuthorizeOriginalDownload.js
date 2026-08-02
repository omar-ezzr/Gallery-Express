const AppError = require("../../../../shared/errors/AppError");
const { licenceGrantRepository } = require("../dependencies");
const catalogModule = require("../../../catalog");
const mediaModule = require("../../../media");

function idsEqual(left, right) {
  return (left?.toString?.() || left) === (right?.toString?.() || right);
}

async function authorizeOriginalDownload({ postId, userId }) {
  const post = await catalogModule.getDownloadAssetMetadata(postId);
  if (!post) {
    throw new AppError("Post not found", 404, "POST_NOT_FOUND");
  }

  if (!post.originalFilePath) {
    throw new AppError("Original file not found", 404, "ORIGINAL_FILE_NOT_FOUND");
  }

  if (!idsEqual(post.ownerId, userId)) {
    const grant = await licenceGrantRepository.findActiveByBuyerAndPost(userId, postId);
    if (!grant || !grant.canAuthorizeDownload()) {
      throw new AppError("Active licence required to download this original file", 403, "LICENCE_REQUIRED");
    }
  }

  return mediaModule.getOriginalFile(post.originalFilePath);
}

module.exports = authorizeOriginalDownload;
