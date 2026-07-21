const path = require("path");

const projectRoot = path.join(__dirname, "..", "..", "..");
const serverRoot = path.join(__dirname, "..", "..");

module.exports = {
  publicPreviewDir: path.join(projectRoot, "client", "public", "explore"),
  privateOriginalsDir: path.join(serverRoot, "private", "uploads", "originals"),
};
