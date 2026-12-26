const path = require("path");

function replaceExtension(originalName = "image.jpg", nextExtension = ".jpg") {
  const base = path.basename(originalName, path.extname(originalName)) || "image";
  return `${base}${nextExtension}`;
}

function createMediaAssets({ fileStorage, imageProcessor }) {
  async function savePublicPreview(buffer, originalName) {
    if (imageProcessor) {
      const processed = await imageProcessor.generateWatermarkedPreview(buffer);
      const previewName = replaceExtension(originalName, processed.extension || ".jpg");
      return fileStorage.savePublicPreview(processed.buffer, previewName);
    }
    return fileStorage.savePublicPreview(buffer, originalName);
  }

  async function processAndSavePostAssets(buffer, originalName) {
    let previewImagePath;
    let originalFilePath;

    try {
      previewImagePath = await savePublicPreview(buffer, originalName);
      originalFilePath = await fileStorage.savePrivateOriginal(buffer, originalName);
      return { previewImagePath, originalFilePath };
    } catch (error) {
      await Promise.all([
        fileStorage.deletePublicPreview(previewImagePath),
        fileStorage.deletePrivateOriginal(originalFilePath),
      ]);
      throw error;
    }
  }

  function getOriginalFile(originalFilePath) {
    return fileStorage.ensureReadablePrivateOriginal(originalFilePath);
  }

  async function deletePostAssets({ previewImagePath, originalFilePath }) {
    await Promise.all([
      fileStorage.deletePublicPreview(previewImagePath),
      fileStorage.deletePrivateOriginal(originalFilePath),
    ]);
  }

  function getPublicPreviewMetadata(previewImagePath) {
    return { previewImagePath };
  }

  return {
    ...fileStorage,
    savePublicPreview,
    processAndSavePostAssets,
    getOriginalFile,
    deletePostAssets,
    getPublicPreviewMetadata,
  };
}

module.exports = createMediaAssets;
