const fs = require("fs");
const path = require("path");
const sharp = require("sharp");
const request = require("supertest");
const { publicPreviewDir, privateOriginalsDir } = require("../src/config/storage");
const sharpImageProcessor = require("../src/modules/media/infrastructure/sharpImageProcessor");
const {
  createTestApp,
  closeTestApp,
  clearDatabase,
  graphQL,
  registerAndLogin,
} = require("./graphql/helpers");

jest.setTimeout(30000);

async function createHighResTestImage(width = 1800, height = 1200) {
  return sharp({
    create: {
      width,
      height,
      channels: 3,
      background: { r: 32, g: 96, b: 168 },
    },
  })
    .png()
    .toBuffer();
}

describe("SharpImageProcessor unit tests", () => {
  test("resizes to max 900px width preserving aspect ratio and composites visible watermark", async () => {
    const highResPng = await createHighResTestImage(1800, 1200);
    const plainResized = await sharp(highResPng)
      .resize({ width: 900, withoutEnlargement: true, fit: "inside" })
      .jpeg({ quality: 78, mozjpeg: true })
      .toBuffer();

    const preview = await sharpImageProcessor.generateWatermarkedPreview(highResPng);
    const metadata = await sharp(preview.buffer).metadata();

    expect(preview.extension).toBe(".jpg");
    expect(preview.format).toBe("jpeg");
    expect(metadata.width).toBe(900);
    expect(metadata.height).toBe(600);
    expect(preview.buffer.equals(plainResized)).toBe(false);
  });

  test("rejects corrupted or empty image buffers with 400 INVALID_IMAGE_FILE", async () => {
    await expect(sharpImageProcessor.generateWatermarkedPreview(Buffer.from("not-an-image")))
      .rejects.toMatchObject({ statusCode: 400, code: "INVALID_IMAGE_FILE" });
    await expect(sharpImageProcessor.generateWatermarkedPreview(Buffer.alloc(0)))
      .rejects.toMatchObject({ statusCode: 400, code: "INVALID_IMAGE_FILE" });
  });
});

describe("Watermarked preview generation and strict original download protection", () => {
  let app;
  let mongoServer;
  let mongoose;
  const createdFiles = [];

  beforeAll(async () => {
    ({ app, mongoServer } = await createTestApp());
    mongoose = require("mongoose");
  });

  afterEach(async () => {
    while (createdFiles.length) {
      const filePath = createdFiles.pop();
      await fs.promises.rm(filePath, { force: true });
    }
    await clearDatabase();
  });

  afterAll(async () => {
    await closeTestApp(mongoServer);
  });

  test("upload generates private untouched original and smaller watermarked preview; public APIs never leak originalFilePath", async () => {
    const owner = await registerAndLogin(app, "photo-owner");
    const highResPng = await createHighResTestImage(1800, 1200);

    const created = await request(app)
      .post("/createPost")
      .set("Authorization", `Bearer ${owner.token}`)
      .field("title", "Atlas Mountains")
      .field("city", "Marrakech")
      .field("name", "Marrakech")
      .field("description", "High resolution landscape")
      .field("category", "Travel")
      .field("isForSale", "true")
      .field("price", "120")
      .field("currency", "MAD")
      .field("licenseType", "commercial")
      .attach("articleImage", highResPng, { filename: "atlas.png", contentType: "image/png" })
      .expect(201);

    const postId = created.body._id;
    expect(created.body.originalFilePath).toBeUndefined();
    expect(created.body.previewImagePath).toMatch(/\.jpg$/);

    const dbPost = await mongoose.connection
      .collection("posts")
      .findOne({ _id: new mongoose.Types.ObjectId(postId) });

    expect(dbPost.originalFilePath).toBeTruthy();
    expect(dbPost.previewImagePath).toBeTruthy();
    expect(dbPost.originalFilePath).not.toBe(dbPost.previewImagePath);

    const previewDiskPath = path.join(publicPreviewDir, path.basename(dbPost.previewImagePath));
    const originalDiskPath = path.join(privateOriginalsDir, path.basename(dbPost.originalFilePath));
    createdFiles.push(previewDiskPath, originalDiskPath);

    const [previewBuffer, originalBuffer] = await Promise.all([
      fs.promises.readFile(previewDiskPath),
      fs.promises.readFile(originalDiskPath),
    ]);

    // Private original is untouched full-resolution bytes
    expect(originalBuffer.equals(highResPng)).toBe(true);
    const originalMeta = await sharp(originalBuffer).metadata();
    expect(originalMeta.width).toBe(1800);
    expect(originalMeta.height).toBe(1200);

    // Public preview is resized (<= 900px) JPEG
    const previewMeta = await sharp(previewBuffer).metadata();
    expect(previewMeta.width).toBe(900);
    expect(previewMeta.height).toBe(600);
    expect(previewMeta.format).toBe("jpeg");

    // Public REST endpoints only expose watermarked preview, never originalFilePath
    const restList = await request(app).get("/posts").expect(200);
    expect(JSON.stringify(restList.body)).not.toContain("originalFilePath");
    expect(JSON.stringify(restList.body)).not.toContain(dbPost.originalFilePath);
    expect(restList.body.posts[0].previewImagePath).toBe(dbPost.previewImagePath);

    const restDetail = await request(app).get(`/posts/${postId}`).expect(200);
    expect(JSON.stringify(restDetail.body)).not.toContain("originalFilePath");
    expect(JSON.stringify(restDetail.body)).not.toContain(dbPost.originalFilePath);
    expect(restDetail.body.previewImagePath).toBe(dbPost.previewImagePath);

    // Public GraphQL endpoints only expose watermarked preview, never originalFilePath
    const gqlFeed = await graphQL(app, `
      query {
        feed(input: { first: 5 }) {
          edges { node { id previewUrl } }
        }
      }
    `).expect(200);
    expect(JSON.stringify(gqlFeed.body)).not.toContain("originalFilePath");
    expect(JSON.stringify(gqlFeed.body)).not.toContain(dbPost.originalFilePath);
    expect(gqlFeed.body.data.feed.edges[0].node.previewUrl).toBe(dbPost.previewImagePath);

    const gqlPost = await graphQL(app, `
      query ($id: ID!) {
        post(id: $id) { id previewUrl }
      }
    `, { id: postId }).expect(200);
    expect(JSON.stringify(gqlPost.body)).not.toContain("originalFilePath");
    expect(gqlPost.body.data.post.previewUrl).toBe(dbPost.previewImagePath);
  });

  test("blocks unauthenticated and unpaid users from original download while streaming full-res original to licensed buyer and owner", async () => {
    const owner = await registerAndLogin(app, "seller-user");
    const buyer = await registerAndLogin(app, "buyer-user");
    const unpaid = await registerAndLogin(app, "unpaid-user");
    const highResPng = await createHighResTestImage(1600, 1000);

    const created = await request(app)
      .post("/createPost")
      .set("Authorization", `Bearer ${owner.token}`)
      .field("title", "Chefchaouen Alley")
      .field("city", "Chefchaouen")
      .field("name", "Chefchaouen")
      .field("description", "Blue pearl photo")
      .field("category", "Travel")
      .field("isForSale", "true")
      .field("price", "80")
      .field("currency", "MAD")
      .field("licenseType", "personal")
      .attach("articleImage", highResPng, { filename: "blue.png", contentType: "image/png" })
      .expect(201);

    const postId = created.body._id;
    const dbPost = await mongoose.connection
      .collection("posts")
      .findOne({ _id: new mongoose.Types.ObjectId(postId) });
    createdFiles.push(
      path.join(publicPreviewDir, path.basename(dbPost.previewImagePath)),
      path.join(privateOriginalsDir, path.basename(dbPost.originalFilePath))
    );

    // 1. Unauthenticated request -> 401 JSON error
    const unauth = await request(app)
      .get(`/marketplace/download/${postId}`)
      .expect(401);
    expect(unauth.body.code).toBe("AUTH_TOKEN_REQUIRED");

    // 2. Unpaid authenticated user -> 403 JSON error, never streams file
    const forbidden = await request(app)
      .get(`/marketplace/download/${postId}`)
      .set("Authorization", `Bearer ${unpaid.token}`)
      .expect(403);
    expect(forbidden.body.success).toBe(false);
    expect(forbidden.body.code).toBe("LICENCE_REQUIRED");

    // 3. Buyer completes purchase -> receives LicenceGrant -> downloads full-res original
    await request(app)
      .post("/marketplace/purchases/manual")
      .set("Authorization", `Bearer ${buyer.token}`)
      .send({ postId, idempotencyKey: "watermark-download-test-1" })
      .expect(201);

    const buyerDownload = await request(app)
      .get(`/marketplace/download/${postId}`)
      .set("Authorization", `Bearer ${buyer.token}`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);

    expect(buyerDownload.headers["cache-control"]).toBe("private, no-store");
    expect(buyerDownload.body.equals(highResPng)).toBe(true);

    // 4. Owner can also download full-res original
    const ownerDownload = await request(app)
      .get(`/marketplace/download/${postId}`)
      .set("Authorization", `Bearer ${owner.token}`)
      .buffer(true)
      .parse((res, callback) => {
        const chunks = [];
        res.on("data", (chunk) => chunks.push(chunk));
        res.on("end", () => callback(null, Buffer.concat(chunks)));
      })
      .expect(200);

    expect(ownerDownload.body.equals(highResPng)).toBe(true);
  });
});
