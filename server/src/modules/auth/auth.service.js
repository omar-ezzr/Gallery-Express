const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { env } = require("../../config/env");
const AppError = require("../../shared/errors/AppError");
const userRepository = require("./user.repository");

async function register({ username, password }) {
  const existingUser = await userRepository.findByUsername(username);

  if (existingUser) {
    throw new AppError("user already exists!", 409, "USER_ALREADY_EXISTS");
  }

  const saltRounds = env.isTest ? 4 : 15;
  const hashPassword = bcrypt.hashSync(password, saltRounds);
  await userRepository.createUser({
    username,
    password: hashPassword,
  });

  return { message: "Admin created succefulty" };
}

async function login({ username, password }) {
  const user = await userRepository.findByUsername(username, true);

  if (!user) {
    throw new AppError("Password or username is not correct!", 401, "INVALID_CREDENTIALS");
  }

  const isPasswordValid = await bcrypt.compare(password, user.password);

  if (!isPasswordValid) {
    throw new AppError("Password or username is not correct!", 401, "INVALID_CREDENTIALS");
  }

  const userId = user._id.toString();
  const token = jwt.sign({ id: userId }, env.secret);

  return { token, adminID: userId, userId };
}

module.exports = {
  register,
  login,
};
