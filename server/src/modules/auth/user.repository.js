const User = require("./user.model");

function findByUsername(username, includePassword = false) {
  const query = User.findOne({ username });
  return includePassword ? query.select("+password") : query;
}

function createUser(data) {
  return User.create(data);
}

module.exports = {
  findByUsername,
  createUser,
};
