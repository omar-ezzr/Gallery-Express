const fs = require("fs");
const express = require("express");
const mongoose = require("mongoose");
const { createCorsMiddleware } = require("./config/cors");
const { publicPreviewDir, privateOriginalsDir } = require("./config/storage");
const identityRoutes = require("./modules/identity/presentation/http/identity.routes");
const catalogRoutes = require("./modules/catalog/presentation/http/catalog.routes");
const boardRoutes = require("./modules/boards/presentation/http/board.routes");
const {
  reactionRoutes,
} = require("./modules/social/presentation/http/reaction.routes");
const moderationRoutes = require("./modules/social/presentation/http/moderation.routes");
const followRoutes = require("./modules/social/presentation/http/follow.routes");
const marketplaceRoutes = require("./modules/marketplace/presentation/http/marketplace.routes");
const createGraphQLServer = require("./shared/presentation/graphql/createGraphQLServer");
const { env } = require("./config/env");
const {
  graphqlRateLimiter,
  uploadDownloadRateLimiter,
} = require("./shared/middleware/rateLimiters");
const requestLoggerMiddleware = require("./shared/middleware/requestLoggerMiddleware");
const notFoundMiddleware = require("./shared/middleware/notFoundMiddleware");
const errorHandler = require("./shared/errors/errorHandler");

const REQUEST_BODY_LIMIT = "100kb";

function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.set("case sensitive routing", true);
  app.use(requestLoggerMiddleware);
  app.use(createCorsMiddleware());
  app.use(express.json({
    limit: REQUEST_BODY_LIMIT,
    verify(req, _res, buf) {
      req.rawBody = buf.toString("utf8");
    },
  }));
  app.use(express.urlencoded({ extended: true, limit: REQUEST_BODY_LIMIT }));

  app.get("/health", (_req, res) => {
    res.json({ status: "ok" });
  });

  app.get("/health/live", (_req, res) => {
    res.json({ status: "live", uptimeSeconds: Math.floor(process.uptime()) });
  });

  app.get("/health/ready", async (_req, res) => {
    const dbReady = mongoose.connection.readyState === 1;
    let storageReady = true;
    try {
      await Promise.all([
        fs.promises.mkdir(publicPreviewDir, { recursive: true }),
        fs.promises.mkdir(privateOriginalsDir, { recursive: true }),
      ]);
      await Promise.all([
        fs.promises.access(publicPreviewDir, fs.constants.W_OK),
        fs.promises.access(privateOriginalsDir, fs.constants.W_OK),
      ]);
    } catch (_error) {
      storageReady = false;
    }

    const ready = dbReady && storageReady;
    return res.status(ready ? 200 : 503).json({
      status: ready ? "ready" : "not_ready",
      checks: {
        database: dbReady ? "ok" : "unavailable",
        storage: storageReady ? "ok" : "unavailable",
      },
    });
  });

  app.use("/api/uploads/photos", uploadDownloadRateLimiter);
  app.use("/api/downloads", uploadDownloadRateLimiter);
  app.use(identityRoutes);
  app.use(catalogRoutes);
  app.use(boardRoutes);
  app.use("/reactions", reactionRoutes);
  app.use(moderationRoutes);
  app.use(followRoutes);
  app.use(marketplaceRoutes);
  app.use(env.graphqlPath, graphqlRateLimiter, createGraphQLServer({
    modules: {
      identity: require("./modules/identity"),
      catalog: require("./modules/catalog"),
      boards: require("./modules/boards"),
      social: require("./modules/social"),
      marketplace: require("./modules/marketplace"),
    },
  }));

  app.use(notFoundMiddleware);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
