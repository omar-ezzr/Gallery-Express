const sharp = require("sharp");
const AppError = require("../../../shared/errors/AppError");
const ImageProcessor = require("../domain/ports/ImageProcessor");

const DEFAULT_MAX_WIDTH = 900;
const DEFAULT_JPEG_QUALITY = 78;
const DEFAULT_WATERMARK_TEXT = "SanpGallery";

function buildWatermarkSvg(width, height, text = DEFAULT_WATERMARK_TEXT) {
  const safeWidth = Math.max(1, Math.round(width));
  const safeHeight = Math.max(1, Math.round(height));
  const fontSize = Math.max(14, Math.min(36, Math.round(safeWidth / 18)));
  const tileWidth = Math.max(140, fontSize * 8);
  const tileHeight = Math.max(90, fontSize * 4);
  const escapedText = String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");

  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${safeWidth}" height="${safeHeight}" viewBox="0 0 ${safeWidth} ${safeHeight}">
      <defs>
        <pattern id="sg-watermark" width="${tileWidth}" height="${tileHeight}" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
          <text
            x="${Math.round(tileWidth / 2)}"
            y="${Math.round(tileHeight / 2)}"
            text-anchor="middle"
            dominant-baseline="middle"
            font-family="Arial, Helvetica, sans-serif"
            font-size="${fontSize}"
            font-weight="700"
            letter-spacing="2"
            fill="rgba(255,255,255,0.34)"
            stroke="rgba(0,0,0,0.22)"
            stroke-width="1"
          >${escapedText}</text>
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill="url(#sg-watermark)" />
    </svg>`
  );
}

class SharpImageProcessor extends ImageProcessor {
  async generateWatermarkedPreview(buffer, options = {}) {
    if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
      throw new AppError("Invalid or empty image file", 400, "INVALID_IMAGE_FILE");
    }

    const maxWidth = options.maxWidth || DEFAULT_MAX_WIDTH;
    const quality = options.quality || DEFAULT_JPEG_QUALITY;
    const watermarkText = options.watermarkText || DEFAULT_WATERMARK_TEXT;

    try {
      const resized = await sharp(buffer)
        .rotate()
        .resize({
          width: maxWidth,
          withoutEnlargement: true,
          fit: "inside",
        })
        .toBuffer({ resolveWithObject: true });

      const { width, height } = resized.info;
      const watermarkSvg = buildWatermarkSvg(width, height, watermarkText);

      const output = await sharp(resized.data)
        .composite([{ input: watermarkSvg, gravity: "northwest" }])
        .jpeg({ quality, mozjpeg: true })
        .toBuffer({ resolveWithObject: true });

      return {
        buffer: output.data,
        extension: ".jpg",
        format: "jpeg",
        width: output.info.width,
        height: output.info.height,
      };
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError("Invalid or corrupted image file", 400, "INVALID_IMAGE_FILE");
    }
  }
}

module.exports = new SharpImageProcessor();
module.exports.SharpImageProcessor = SharpImageProcessor;
module.exports.buildWatermarkSvg = buildWatermarkSvg;
module.exports.DEFAULT_MAX_WIDTH = DEFAULT_MAX_WIDTH;
