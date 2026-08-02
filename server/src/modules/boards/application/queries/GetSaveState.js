function createGetSaveState({ savedPostRepository }) {
  return function getSaveState({ boardId, postId, userId }) {
    return savedPostRepository.findOne({ boardId, postId, userId });
  };
}

module.exports = createGetSaveState;
