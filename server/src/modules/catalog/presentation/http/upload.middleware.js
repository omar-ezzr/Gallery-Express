const multer = require("multer");
const AppError = require("../../../../shared/errors/AppError");

const allowedMimeTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  fileFilter(req, file, callback) {
    if (!allowedMimeTypes.has(file.mimetype)) {
      return callback(new multer.MulterError("LIMIT_UNEXPECTED_FILE", "articleImage"));
    }

    return callback(null, true);
  },
});

function singleArticleImage(req, res, next) {
  upload.single("articleImage")(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        return next(new AppError("Image size must be 5MB or less", 400, "UPLOAD_TOO_LARGE"));
      }

      return next(new AppError("Only image uploads are allowed", 400, "INVALID_UPLOAD_TYPE"));
    }

    if (error) {
      return next(new AppError(error.message || "Invalid upload", 400, "INVALID_UPLOAD"));
    }

    if (!req.file) {
      return next(new AppError("name, description and articleImage are required", 400, "FILE_REQUIRED"));
    }

    return next();
  });
}

module.exports = {
  singleArticleImage,
};
