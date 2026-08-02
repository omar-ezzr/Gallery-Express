function downloadResponse(res, original) {
  return res.download(original.path, original.filename);
}

module.exports = {
  downloadResponse,
};
