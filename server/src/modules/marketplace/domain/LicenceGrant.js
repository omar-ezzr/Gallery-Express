class LicenceGrant {
  constructor(data) {
    this.id = data.id;
    this.orderId = data.orderId;
    this.buyerId = data.buyerId;
    this.sellerId = data.sellerId;
    this.postId = data.postId;
    this.licenceType = data.licenceType;
    this.status = data.status || "active";
    this.grantedAt = data.grantedAt || new Date();
    this.revokedAt = data.revokedAt || null;
    this.downloadCount = data.downloadCount || 0;
    this.lastDownloadedAt = data.lastDownloadedAt || null;
  }

  revoke(date = new Date()) {
    this.status = "revoked";
    this.revokedAt = date;
    return this;
  }

  canAuthorizeDownload() {
    return this.status === "active";
  }
}

module.exports = LicenceGrant;
