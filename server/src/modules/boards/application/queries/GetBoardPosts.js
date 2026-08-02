function createGetBoardPosts({ savedPostRepository, catalogApi }) {
  return async function getBoardPosts(boardId) {
    const savedPosts = await savedPostRepository.findByBoard(boardId);
    const postIds = savedPosts.map((item) => item.postId);
    const posts = postIds.length ? await catalogApi.getPostsByIds(postIds) : [];
    const enrichedPosts = await catalogApi.enrichPostsWithOwners(posts);
    const postsById = new Map(enrichedPosts.map((post) => [post._id.toString(), post]));

    return savedPosts.map((savedPost) => ({
      ...savedPost.toObject(),
      post: postsById.get(savedPost.postId.toString()) || null,
    }));
  };
}

module.exports = createGetBoardPosts;
