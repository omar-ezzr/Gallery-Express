const socialModule = require("../../index");

function toHeartResponse(result) {
  return {
    heartCount: result.heartCount || 0,
    reactedByCurrentUser: Boolean(result.reactedByCurrentUser),
  };
}

async function toggleHeart(req, res) {
  const result = await socialModule.toggleHeart({
    userId: req.user.id,
    postId: req.params.postId,
  });
  return res.json(toHeartResponse(result));
}

module.exports = {
  toggleHeart,
};
