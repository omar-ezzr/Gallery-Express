const AppError = require("../../../../shared/errors/AppError");

function createAuthenticateUser({ userRepository, passwordHasher, tokenIssuer }) {
  return async function authenticateUser({ username, password }) {
    const normalizedUsername = String(username || "").trim().toLowerCase();
    const user = await userRepository.findByUsername(normalizedUsername, true);

    if (!user) {
      throw new AppError("Password or username is not correct!", 401, "INVALID_CREDENTIALS");
    }

    if (["suspended", "disabled"].includes(user.accountStatus)) {
      throw new AppError("Account is not active", 403, "ACCOUNT_NOT_ACTIVE");
    }

    const storedPasswordHash = user.passwordHash || user.password;
    const passwordMatches = storedPasswordHash
      ? await passwordHasher.compare(password, storedPasswordHash)
      : false;

    if (!passwordMatches) {
      throw new AppError("Password or username is not correct!", 401, "INVALID_CREDENTIALS");
    }

    const userId = user._id.toString();
    return {
      token: tokenIssuer.issue({ userId }),
      userId,
    };
  };
}

module.exports = createAuthenticateUser;
