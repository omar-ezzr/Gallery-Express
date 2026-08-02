function createCreateBoard({ boardRepository }) {
  return function createBoard(data, userId) {
    return boardRepository.create({
      title: data.title,
      description: data.description,
      ownerId: userId,
      visibility: data.visibility,
    });
  };
}

module.exports = createCreateBoard;
