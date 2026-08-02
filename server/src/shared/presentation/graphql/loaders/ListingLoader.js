const DataLoader = require("dataloader");

function createListingLoader() {
  return new DataLoader(async (posts) => posts.map((post) => ({
    isForSale: Boolean(post.isForSale),
    amountMinor: post.isForSale ? Math.round((post.price || 0) * 100) : null,
    currency: post.isForSale ? post.currency || "MAD" : null,
    licenceType: post.isForSale ? post.licenseType || post.licenceType || "personal" : null,
  })), { cacheKeyFn: (post) => post.id || post._id?.toString?.() || JSON.stringify(post) });
}

module.exports = createListingLoader;
