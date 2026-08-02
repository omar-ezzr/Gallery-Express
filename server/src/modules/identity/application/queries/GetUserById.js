function createGetUserById({ userRepository }) {
  return function getUserById(userId) {
    return userRepository.findPublicById(userId);
  };
}

module.exports = createGetUserById;
