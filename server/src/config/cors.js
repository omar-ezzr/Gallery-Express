const cors = require("cors");
const { env } = require("./env");

function createCorsMiddleware() {
  return cors({
    origin(origin, callback) {
      if (!origin && !env.isProduction) {
        return callback(null, true);
      }

      if (origin === env.clientOrigin) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
  });
}

module.exports = {
  createCorsMiddleware,
};
