const AppError = require("../../shared/errors/AppError");
const boardRepository = require("./board.repository");
const postRepository = require("../posts/post.repository");

async function requireOwnedBoard(boardId, userId) {
  const board = await boardRepository.findBoardById(boardId);

  if (!board) {
    throw new AppError("Board not found", 404, "BOARD_NOT_FOUND");
  }

  if (board.ownerId !== userId) {
    throw new AppError("You do not have access to this board", 403, "BOARD_FORBIDDEN");
  }

  return board;
}

async function createBoard(data, userId) {
  return boardRepository.createBoard({
    title: data.title,
    description: data.description,
    ownerId: userId,
    visibility: data.visibility,
  });
}

function listMyBoards(userId) {
  return boardRepository.findBoardsByOwner(userId);
}

async function getBoard(boardId, userId) {
  const board = await boardRepository.findBoardById(boardId);

  if (!board) {
    throw new AppError("Board not found", 404, "BOARD_NOT_FOUND");
  }

  if (board.visibility === "private" && board.ownerId !== userId) {
    throw new AppError("You do not have access to this board", 403, "BOARD_FORBIDDEN");
  }

  const savedPosts = await boardRepository.findSavedPosts(boardId);
  const postIds = savedPosts.map((item) => item.postId);
  const posts = postIds.length ? await postRepository.publicPostQuery({ _id: { $in: postIds } }) : [];
  const postsById = new Map(posts.map((post) => [post._id.toString(), post]));

  return {
    board,
    savedPosts: savedPosts.map((savedPost) => ({
      ...savedPost.toObject(),
      post: postsById.get(savedPost.postId) || null,
    })),
  };
}

async function updateBoard(boardId, data, userId) {
  const board = await requireOwnedBoard(boardId, userId);

  if (data.title !== undefined) {
    board.title = data.title;
  }

  if (data.description !== undefined) {
    board.description = data.description;
  }

  if (data.visibility !== undefined) {
    board.visibility = data.visibility;
  }

  await board.save();
  return board;
}

async function deleteBoard(boardId, userId) {
  await requireOwnedBoard(boardId, userId);
  await Promise.all([
    boardRepository.deleteSavedPostsForBoard(boardId),
    boardRepository.deleteBoard(boardId),
  ]);

  return { message: "Board deleted successfully" };
}

async function savePost(boardId, postId, userId) {
  await requireOwnedBoard(boardId, userId);

  const post = await postRepository.findPublicById(postId);
  if (!post) {
    throw new AppError("Post not found", 404, "POST_NOT_FOUND");
  }

  const existingSave = await boardRepository.findSavedPost({ boardId, postId, userId });
  if (existingSave) {
    return {
      message: "Post already saved to this board",
      alreadySaved: true,
      savedPost: existingSave,
    };
  }

  try {
    const savedPost = await boardRepository.createSavedPost({ boardId, postId, userId });
    return {
      message: "Post saved to board",
      alreadySaved: false,
      savedPost,
    };
  } catch (error) {
    if (error.code === 11000) {
      return {
        message: "Post already saved to this board",
        alreadySaved: true,
      };
    }

    throw error;
  }
}

async function removeSavedPost(boardId, postId, userId) {
  await requireOwnedBoard(boardId, userId);

  const post = await postRepository.findPublicById(postId);
  if (!post) {
    throw new AppError("Post not found", 404, "POST_NOT_FOUND");
  }

  await boardRepository.deleteSavedPost({ boardId, postId, userId });
  return { message: "Post removed from board" };
}

module.exports = {
  createBoard,
  listMyBoards,
  getBoard,
  updateBoard,
  deleteBoard,
  savePost,
  removeSavedPost,
};
