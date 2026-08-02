const authService = require("./auth.service");

async function register(req, res) {
  const result = await authService.register(req.body);
  return res.status(201).json(result);
}

async function login(req, res) {
  const result = await authService.login(req.body);
  return res.json(result);
}

async function getPublicProfile(req, res) {
  const result = await authService.getPublicProfile(req.params.id, req.user?.id || "");
  return res.json(result);
}

async function updateMyProfile(req, res) {
  const result = await authService.updateMyProfile(req.user.id, req.body);
  return res.json(result);
}

module.exports = {
  register,
  login,
  getPublicProfile,
  updateMyProfile,
};
