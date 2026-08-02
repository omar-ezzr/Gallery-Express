const DataLoader = require("dataloader");

function createLicenceGrantLoader({ marketplace }) {
  return new DataLoader(async (orderIds) => {
    const uniqueIds = Array.from(new Set(orderIds.map((id) => id?.toString?.() || id)));
    const grants = await marketplace.getLicenceGrantsByOrderIds(uniqueIds);
    const grantsByOrderId = new Map(grants.map((grant) => [grant.orderId?.toString?.() || grant.orderId, grant]));
    return orderIds.map((id) => grantsByOrderId.get(id?.toString?.() || id) || null);
  });
}

module.exports = createLicenceGrantLoader;
