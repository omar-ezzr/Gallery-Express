const identity = require("../../index");

async function register(req, res) {
  const result = await identity.registerUser(req.body);
  return res.status(201).json({ message: result.message });
}

async function login(req, res) {
  const result = await identity.authenticateUser(req.body);
  return res.json({
    ...result,
    adminID: result.userId,
  });
}

async function getPublicProfile(req, res) {
  const result = await identity.getPublicProfile(req.params.id, req.user?.id || "");
  return res.json(result);
}

async function updateMyProfile(req, res) {
  const result = await identity.updateMyProfile(req.user.id, req.body);
  return res.json(result);
}

module.exports = {
  register,
  login,
  getPublicProfile,
  updateMyProfile,
};
