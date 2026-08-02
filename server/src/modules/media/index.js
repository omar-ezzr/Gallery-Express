const createMediaAssets = require("./application/mediaAssets");
const fileStorage = require("./infrastructure/localFileStorage");

const mediaAssets = createMediaAssets({ fileStorage });

module.exports = {
  savePublicPreview: mediaAssets.savePublicPreview,
  savePrivateOriginal: mediaAssets.savePrivateOriginal,
  deletePublicPreview: mediaAssets.deletePublicPreview,
  deletePrivateOriginal: mediaAssets.deletePrivateOriginal,
  ensureReadablePrivateOriginal: mediaAssets.ensureReadablePrivateOriginal,
  getOriginalFile: mediaAssets.getOriginalFile,
  deletePostAssets: mediaAssets.deletePostAssets,
  getPublicPreviewMetadata: mediaAssets.getPublicPreviewMetadata,
};
