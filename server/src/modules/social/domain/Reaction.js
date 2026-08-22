class Reaction {
  constructor(data) {
    this.id = data.id;
    this.userId = data.userId;
    this.postId = data.postId;
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }

  static create(data) {
    return new Reaction(data);
  }

  remove() {
    return {
      userId: this.userId,
      postId: this.postId,
    };
  }
}

module.exports = Reaction;
