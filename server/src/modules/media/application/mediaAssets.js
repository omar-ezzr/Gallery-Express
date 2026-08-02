function createMediaAssets({ fileStorage }) {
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
    getOriginalFile,
    deletePostAssets,
    getPublicPreviewMetadata,
  };
}

module.exports = createMediaAssets;
