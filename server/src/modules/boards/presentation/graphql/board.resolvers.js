const { requireAuthenticatedUser } = require("../../../../shared/presentation/graphql/errors");

function normalizeBoard(boardOrResult) {
  const board = boardOrResult?.board || boardOrResult;
  if (!board) {
    return null;
  }

  const data = board.toObject ? board.toObject() : board;
  return {
    ...data,
    id: data.id || data._id?.toString?.() || data._id,
    ownerId: data.ownerId?.toString?.() || data.ownerId,
    coverPostId: data.coverPostId?.toString?.() || data.coverPostId,
    savedPosts: boardOrResult?.savedPosts,
  };
}

function normalizeSavedPost(savedPost) {
  const data = savedPost.toObject ? savedPost.toObject() : savedPost;
  return {
    ...data,
    id: data.id || data._id?.toString?.() || data._id,
    postId: data.postId?.toString?.() || data.postId,
  };
}

module.exports = {
  Query: {
    myBoards: async (_source, _args, context) => {
      const currentUser = requireAuthenticatedUser(context);
      const boards = await context.modules.boards.getUserBoards(currentUser.id);
      return boards.map(normalizeBoard);
    },
    board: async (_source, { id }, context) => {
      const result = await context.loaders.boardById.load(id);
      return normalizeBoard(result);
    },
  },
  Board: {
    id: (board) => board.id,
    title: (board) => board.title,
    description: (board) => board.description || "",
    visibility: (board) => board.visibility || "public",
    owner: (board, _args, context) => context.loaders.userById.load(board.ownerId),
    coverPost: (board, _args, context) => (board.coverPostId ? context.loaders.postById.load(board.coverPostId) : null),
    savedPosts: async (board, _args, context) => {
      if (board.savedPosts) {
        return board.savedPosts.map(normalizeSavedPost);
      }
      const result = await context.loaders.boardById.load(board.id);
      return (result?.savedPosts || []).map(normalizeSavedPost);
    },
    createdAt: (board) => board.createdAt,
    updatedAt: (board) => board.updatedAt,
  },
  SavedPost: {
    id: (savedPost) => savedPost.id,
    post: (savedPost, _args, context) => (
      savedPost.post ? savedPost.post : context.loaders.postById.load(savedPost.postId)
    ),
    createdAt: (savedPost) => savedPost.createdAt,
  },
};
