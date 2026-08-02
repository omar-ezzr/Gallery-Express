const DataLoader = require("dataloader");

function createBoardLoader({ boards, currentUserId }) {
  return new DataLoader(async (boardIds) => Promise.all(boardIds.map(async (boardId) => {
    try {
      return await boards.getBoardById(boardId, currentUserId || "");
    } catch (error) {
      if (error.statusCode === 404) {
        return null;
      }
      throw error;
    }
  })));
}

module.exports = createBoardLoader;
