const mongoose = require("mongoose");
const createApp = require("./app");
const { env } = require("./config/env");
const { connectDatabase, disconnectDatabase } = require("./config/database");
const { cacheService } = require("./shared/cache");

async function start() {
  try {
    await connectDatabase();
    console.log("MongoDB connected");

    const app = createApp();
    const server = app.listen(env.port, () => {
      console.log(`server listening on ${env.port}`);
    });

    server.on("error", async (error) => {
      console.error("HTTP server failed:", error.message);
      await cacheService.disconnect();
      await disconnectDatabase();
      process.exit(1);
    });

    async function shutdown(signal) {
      console.log(`${signal} received. Shutting down.`);
      server.close(async () => {
        await cacheService.disconnect();
        await disconnectDatabase();
        process.exit(0);
      });
    }

    process.on("SIGTERM", () => shutdown("SIGTERM"));
    process.on("SIGINT", () => shutdown("SIGINT"));

    return server;
  } catch (error) {
    console.error("Server startup failed:", error.message);
    if (mongoose.connection.readyState !== 0) {
      await disconnectDatabase();
    }
    process.exit(1);
  }
}

if (require.main === module) {
  start();
}

module.exports = {
  start,
};
