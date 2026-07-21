const express = require("express");
const { createCorsMiddleware } = require("./config/cors");
const authRoutes = require("./modules/auth/auth.routes");
const postRoutes = require("./modules/posts/post.routes");
const boardRoutes = require("./modules/boards/board.routes");
const purchaseRoutes = require("./modules/purchases/purchase.routes");
const notFoundMiddleware = require("./shared/middleware/notFoundMiddleware");
const errorHandler = require("./shared/errors/errorHandler");

function createApp() {
  const app = express();

  app.set("case sensitive routing", true);
  app.use(createCorsMiddleware());
  app.use(express.json());

  app.use(authRoutes);
  app.use(postRoutes);
  app.use(boardRoutes);
  app.use(purchaseRoutes);

  app.use(notFoundMiddleware);
  app.use(errorHandler);

  return app;
}

module.exports = createApp;
