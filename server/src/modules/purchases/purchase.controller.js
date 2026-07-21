const purchaseService = require("./purchase.service");

async function createManualPurchase(req, res) {
  const result = await purchaseService.createManualPurchase(req.body.postId, req.user.id);
  return res.status(result.existing ? 200 : 201).json(result.purchase);
}

async function listMyPurchases(req, res) {
  const purchases = await purchaseService.listMyPurchases(req.user.id);
  return res.json(purchases);
}

async function listMySales(req, res) {
  const sales = await purchaseService.listMySales(req.user.id);
  return res.json(sales);
}

async function downloadOriginal(req, res) {
  const original = await purchaseService.authorizeDownload(req.params.postId, req.user.id);
  return res.download(original.path, original.filename);
}

module.exports = {
  createManualPurchase,
  listMyPurchases,
  listMySales,
  downloadOriginal,
};
