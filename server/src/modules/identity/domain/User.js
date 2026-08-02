class User {
  constructor(data) {
    this.id = data.id;
    this.username = data.username;
    this.passwordHash = data.passwordHash;
    this.role = data.role || "user";
    this.accountStatus = data.accountStatus || "active";
    this.createdAt = data.createdAt;
    this.updatedAt = data.updatedAt;
  }
}

module.exports = User;
