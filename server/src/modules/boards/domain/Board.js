class Board {
  constructor(data) {
    this.id = data.id;
    this.title = data.title;
    this.description = data.description || "";
    this.ownerId = data.ownerId;
    this.visibility = data.visibility || "public";
    this.coverPostId = data.coverPostId || null;
  }
}

module.exports = Board;
