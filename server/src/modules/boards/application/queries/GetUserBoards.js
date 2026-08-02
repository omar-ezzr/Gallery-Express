function createGetUserBoards({ boardRepository }) {
  return function getUserBoards(userId) {
    return boardRepository.findByOwner(userId);
  };
}

module.exports = createGetUserBoards;
