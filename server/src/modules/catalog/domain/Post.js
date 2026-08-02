class Post {
  constructor(data) {
    this.id = data.id;
    this.title = data.title;
    this.city = data.city;
    this.description = data.description;
    this.category = data.category;
    this.tags = data.tags || [];
    this.previewImagePath = data.previewImagePath;
    this.originalFilePath = data.originalFilePath;
    this.ownerId = data.ownerId;
    this.reactionCount = data.reactionCount || 0;
    this.price = data.price || 0;
    this.currency = data.currency || "MAD";
    this.isForSale = Boolean(data.isForSale);
    this.licenseType = data.licenseType || "personal";
    this.status = data.status || "published";
  }
}

module.exports = Post;
