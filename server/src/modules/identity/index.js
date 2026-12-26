const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { env } = require("../../config/env");
const MongoUserRepository = require("./infrastructure/mongoose/repositories/MongoUserRepository");
const createRegisterUser = require("./application/commands/RegisterUser");
const createAuthenticateUser = require("./application/commands/AuthenticateUser");
const createGetPublicProfile = require("./application/queries/GetPublicProfile");
const { createUpdateMyProfile, normalizeInstagramUsername } = require("./application/commands/UpdateMyProfile");
const createGetUserById = require("./application/queries/GetUserById");
const createGetUsersByIds = require("./application/queries/GetUsersByIds");

function sanitizeUser(user) {
  if (!user) {
    return null;
  }

  const data = user.toObject ? user.toObject() : { ...user };
  delete data.password;
  delete data.passwordHash;

  return {
    _id: data._id?.toString?.() || data._id,
    username: data.username || "",
    role: data.role || "user",
    accountStatus: data.accountStatus || "active",
    displayName: data.displayName || "",
    avatarUrl: data.avatarUrl || "",
    instagramUsername: data.instagramUsername || "",
  };
}

const userRepository = new MongoUserRepository();

const tokenIssuer = {
  issue({ userId }) {
    return jwt.sign(
      { id: userId },
      env.jwtSecret,
      {
        expiresIn: env.jwtExpiresIn,
        issuer: env.jwtIssuer,
        audience: env.jwtAudience,
        subject: userId,
      }
    );
  },
};

const registerUser = createRegisterUser({
  userRepository,
  passwordHasher: bcrypt,
  bcryptCost: env.bcryptCost,
});

const authenticateUser = createAuthenticateUser({
  userRepository,
  passwordHasher: bcrypt,
  tokenIssuer,
});

const getUserById = createGetUserById({ userRepository });
const getUsersByIds = createGetUsersByIds({ userRepository });

function getUsersByUsernameSearch(regex) {
  return userRepository.findPublicByUsernameRegex(regex);
}

function userExists(userId) {
  return userRepository.exists(userId);
}

const getPublicProfile = createGetPublicProfile({
  userRepository,
  sanitizeUser,
  boardsApi: {
    getBoardsForProfile(ownerId, viewerId) {
      return require("../boards").getBoardsForProfile(ownerId, viewerId);
    },
  },
  catalogApi: {
    listPosts(input) {
      return require("../catalog").listPosts(input);
    },
  },
  socialApi: {
    getFollowStats(userId, viewerId) {
      return require("../social").getFollowStats(userId, viewerId);
    },
  },
});

const updateMyProfile = createUpdateMyProfile({
  userRepository,
  sanitizeUser,
});

async function setAccountStatus(userId, accountStatus) {
  return userRepository.updateProfile(userId, { accountStatus });
}

async function setUserRole(userId, role) {
  return userRepository.updateProfile(userId, { role });
}

module.exports = {
  registerUser,
  authenticateUser,
  getPublicProfile,
  updateMyProfile,
  getUsersByIds,
  getUserById,
  getUsersByUsernameSearch,
  userExists,
  setAccountStatus,
  setUserRole,
  normalizeInstagramUsername,
  sanitizeUser,
};
