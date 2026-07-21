const AppError = require("../../shared/errors/AppError");
const purchaseRepository = require("./purchase.repository");
const postRepository = require("../posts/post.repository");
const fileStorage = require("../files/file-storage.service");

async function getPurchasesWithPosts(query) {
  const purchases = await purchaseRepository.findPurchases(query);
  const postIds = purchases.map((purchase) => purchase.postId);
  const posts = postIds.length
    ? await postRepository.publicPostQuery({ _id: { $in: postIds } })
    : [];
  const postsById = new Map(posts.map((post) => [post._id.toString(), post]));

  return purchases.map((purchase) => ({
    ...purchase.toObject(),
    post: postsById.get(purchase.postId) || null,
  }));
}

async function createManualPurchase(postId, buyerId) {
  const post = await postRepository.findPrivateById(postId);

  if (!post) {
    throw new AppError("Post not found", 404, "POST_NOT_FOUND");
  }

  if (!post.isForSale) {
    throw new AppError("This post is not for sale", 400, "POST_NOT_FOR_SALE");
  }

  if (post.userID === buyerId) {
    throw new AppError("You cannot buy your own post", 400, "SELLER_CANNOT_BUY_OWN_POST");
  }

  const existingPurchase = await purchaseRepository.findCompletedPurchase(buyerId, post._id.toString());
  if (existingPurchase) {
    return { purchase: existingPurchase, existing: true };
  }

  const purchase = await purchaseRepository.createPurchase({
    buyerId,
    sellerId: post.userID,
    postId: post._id.toString(),
    amount: post.price,
    currency: post.currency || "MAD",
    status: "completed",
    paymentProvider: "manual",
    licenseType: post.licenseType || "personal",
  });

  return { purchase, existing: false };
}

function listMyPurchases(userId) {
  return getPurchasesWithPosts({ buyerId: userId });
}

function listMySales(userId) {
  return getPurchasesWithPosts({ sellerId: userId });
}

async function authorizeDownload(postId, userId) {
  const post = await postRepository.findPrivateById(postId);

  if (!post) {
    throw new AppError("Post not found", 404, "POST_NOT_FOUND");
  }

  if (!post.originalFilePath) {
    throw new AppError("Original file not found", 404, "ORIGINAL_FILE_NOT_FOUND");
  }

  const isOwner = post.userID === userId;
  const purchase = isOwner ? null : await purchaseRepository.findCompletedPurchase(userId, post._id.toString());

  if (!isOwner && !purchase) {
    throw new AppError("Purchase required to download this original file", 403, "PURCHASE_REQUIRED");
  }

  const original = await fileStorage.ensureReadablePrivateOriginal(post.originalFilePath);

  if (purchase) {
    purchase.downloadedAt = new Date();
    await purchase.save();
  }

  return original;
}

module.exports = {
  createManualPurchase,
  listMyPurchases,
  listMySales,
  authorizeDownload,
};
