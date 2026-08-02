function userId(user) {
  return user?.id || user?._id?.toString?.() || user?._id;
}

module.exports = {
  User: {
    id: userId,
    username: (user) => user.username || "",
    role: (user) => user.role || "user",
    accountStatus: (user) => user.accountStatus || "active",
    createdAt: (user) => user.createdAt,
  },
};
