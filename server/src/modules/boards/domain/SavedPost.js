class SavedPost {
  constructor(data) {
    this.id = data.id;
    this.boardId = data.boardId;
    this.postId = data.postId;
    this.userId = data.userId;
  }
}

module.exports = SavedPost;
