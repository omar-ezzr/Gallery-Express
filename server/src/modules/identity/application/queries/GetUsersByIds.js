function createGetUsersByIds({ userRepository }) {
  return function getUsersByIds(userIds) {
    return userRepository.findPublicByIds(userIds);
  };
}

module.exports = createGetUsersByIds;
