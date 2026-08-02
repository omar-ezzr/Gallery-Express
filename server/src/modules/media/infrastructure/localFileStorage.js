const crypto = require("crypto");
const fs = require("fs");
const path = require("path");
const { publicPreviewDir, privateOriginalsDir } = require("../../../config/storage");
const AppError = require("../../../shared/errors/AppError");

const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".gif"]);

function createUniqueFilename(originalName = "") {
  const extension = path.extname(originalName).toLowerCase();

  if (!allowedExtensions.has(extension)) {
    throw new AppError("Unsupported image type", 400, "UNSUPPORTED_IMAGE_TYPE");
  }

  return `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${extension}`;
}

function safeBasename(pathOrFilename) {
  return path.basename(pathOrFilename || "");
}

async function writeFile(directory, filename, buffer) {
  await fs.promises.mkdir(directory, { recursive: true });
  await fs.promises.writeFile(path.join(directory, filename), buffer);
  return filename;
}

async function deleteFile(directory, pathOrFilename) {
  if (!pathOrFilename) {
    return;
  }

  const filename = safeBasename(pathOrFilename);
  await fs.promises.rm(path.join(directory, filename), { force: true });
}

async function savePublicPreview(buffer, originalName) {
  const filename = createUniqueFilename(originalName);
  return writeFile(publicPreviewDir, filename, buffer);
}

async function savePrivateOriginal(buffer, originalName) {
  const filename = createUniqueFilename(originalName);
  return writeFile(privateOriginalsDir, filename, buffer);
}

async function deletePublicPreview(pathOrFilename) {
  return deleteFile(publicPreviewDir, pathOrFilename);
}

async function deletePrivateOriginal(pathOrFilename) {
  return deleteFile(privateOriginalsDir, pathOrFilename);
}

function resolvePrivateOriginalPath(storedPath) {
  const filename = safeBasename(storedPath);
  const resolvedPath = path.resolve(privateOriginalsDir, filename);
  const storageRoot = path.resolve(privateOriginalsDir);

  if (!resolvedPath.startsWith(storageRoot + path.sep)) {
    throw new AppError("Invalid original file path", 400, "INVALID_FILE_PATH");
  }

  return { filename, path: resolvedPath };
}

async function ensureReadablePrivateOriginal(storedPath) {
  const resolved = resolvePrivateOriginalPath(storedPath);

  try {
    await fs.promises.access(resolved.path, fs.constants.R_OK);
    return resolved;
  } catch (error) {
    throw new AppError("Original file not found", 404, "ORIGINAL_FILE_NOT_FOUND");
  }
}

module.exports = {
  createUniqueFilename,
  savePublicPreview,
  savePrivateOriginal,
  deletePublicPreview,
  deletePrivateOriginal,
  resolvePrivateOriginalPath,
  ensureReadablePrivateOriginal,
};
