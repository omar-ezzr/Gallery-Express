const express = require("express");
const { createCorsMiddleware } = require("./config/cors");
const identityRoutes = require("./modules/identity/presentation/http/identity.routes");
const catalogRoutes = require("./modules/catalog/presentation/http/catalog.routes");
const boardRoutes = require("./modules/boards/presentation/http/board.routes");
const {
  reactionRoutes,
} = require("./modules/social/presentation/http/reaction.routes");
const marketplaceRoutes = require("./modules/marketplace/presentation/http/marketplace.routes");
const createGraphQLServer = require("./shared/presentation/graphql/createGraphQLServer");
const { env } = require("./config/env");
const {
  graphqlRateLimiter,
  uploadDownloadRateLimiter,
} = require("./shared/middleware/rateLimiters");
const notFoundMiddleware = require("./shared/middleware/notFoundMiddleware");
const errorHandler = require("./shared/errors/errorHandler");

const REQUEST_BODY_LIMIT = "100kb";

function createApp() {
  const app = express();

  app.set("trust proxy", 1);
  app.set("case sensitive routing", true);
  app.use(createCorsMiddleware());
  app.use(express.json({ limit: REQUEST_BODY_LIMIT }));
  app.use(express.urlencoded({ extended: true, limit: REQUEST_BODY_LIMIT }));

  app.get("/health", (req, res) => {
    res.json({ status: "ok" });
  });

  app.use("/api/uploads/photos", uploadDownloadRateLimiter);
  app.use("/api/downloads", uploadDownloadRateLimiter);
  app.use(identityRoutes);
  app.use(catalogRoutes);
  app.use(boardRoutes);
  app.use("/reactions", reactionRoutes);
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
