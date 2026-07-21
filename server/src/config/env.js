const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.join(__dirname, "..", "..", "data.env") });

function validateEnv(rawEnv = process.env) {
  const nodeEnv = rawEnv.NODE_ENV || "development";
  const port = Number.parseInt(rawEnv.PORT || "3001", 10);
  const clientOrigin = rawEnv.CLIENT_ORIGIN || "http://localhost:3000";

  if (!rawEnv.MONGO_URL) {
    throw new Error("MONGO_URL is required");
  }

  if (!rawEnv.SECRET || rawEnv.SECRET.trim().length < 8) {
    throw new Error("SECRET is required and must be at least 8 characters");
  }

  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error("PORT must be a valid TCP port number");
  }

  return {
    mongoUrl: rawEnv.MONGO_URL,
    secret: rawEnv.SECRET,
    port,
    clientOrigin,
    nodeEnv,
    isProduction: nodeEnv === "production",
    isTest: nodeEnv === "test",
  };
}

const env = validateEnv();

module.exports = {
  env,
  validateEnv,
};
