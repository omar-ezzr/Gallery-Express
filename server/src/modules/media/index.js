const createMediaAssets = require("./application/mediaAssets");
const fileStorage = require("./infrastructure/localFileStorage");
const imageProcessor = require("./infrastructure/sharpImageProcessor");

const mediaAssets = createMediaAssets({ fileStorage, imageProcessor });

module.exports = {
  savePublicPreview: mediaAssets.savePublicPreview,
  savePrivateOriginal: mediaAssets.savePrivateOriginal,
  processAndSavePostAssets: mediaAssets.processAndSavePostAssets,
  deletePublicPreview: mediaAssets.deletePublicPreview,
  deletePrivateOriginal: mediaAssets.deletePrivateOriginal,
  ensureReadablePrivateOriginal: mediaAssets.ensureReadablePrivateOriginal,
  getOriginalFile: mediaAssets.getOriginalFile,
  deletePostAssets: mediaAssets.deletePostAssets,
  getPublicPreviewMetadata: mediaAssets.getPublicPreviewMetadata,
};
