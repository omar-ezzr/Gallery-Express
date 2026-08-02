const AppError = require("../../../../shared/errors/AppError");

function createRegisterUser({ userRepository, passwordHasher, bcryptCost }) {
  return async function registerUser({ username, password }) {
    const normalizedUsername = String(username || "").trim().toLowerCase();
    const existingUser = await userRepository.findByUsername(normalizedUsername);
    if (existingUser) {
      throw new AppError("user already exists!", 409, "USER_ALREADY_EXISTS");
    }

    const passwordHash = await passwordHasher.hash(password, bcryptCost);
    const user = await userRepository.create({
      username: normalizedUsername,
      passwordHash,
      role: "user",
      accountStatus: "active",
    });

    return {
      userId: user._id.toString(),
      message: "User created successfully",
    };
  };
}

module.exports = createRegisterUser;
