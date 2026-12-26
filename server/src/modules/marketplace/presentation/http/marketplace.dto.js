function downloadResponse(res, original) {
  res.setHeader("Cache-Control", "private, no-store");
  return res.download(original.path, original.filename);
}

module.exports = {
  downloadResponse,
};
