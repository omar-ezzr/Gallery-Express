class Reaction {
  constructor(data) {
    this.id = data.id;
    this.userId = data.userId;
    this.postId = data.postId;
    this.type = data.type || "like";
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }
}

module.exports = Reaction;
