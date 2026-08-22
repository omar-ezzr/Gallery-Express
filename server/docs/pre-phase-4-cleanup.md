# Pre-Phase 4 Cleanup

This cleanup removed code with no active runtime caller after Phase 3 and the Heart-only reaction refactor. Historical migrations `001` through `007` remain part of the upgrade chain and were intentionally retained.

## Removed

### Routes

- `GET /Posts`
- `GET /Rabat`
- `GET /Casa`
- `GET /Marakkech`
- `PUT /updateLIKE/:id`
- `PUT /updateLIKEDecr/:id`
- `PUT /updateHeart/:id`
- `PUT /updateHeartDecr/:id`
- `DELETE /reactions/:postId/heart`

Evidence: repository searches found no active `client/src` callers after the unused legacy `client/src/component/explore/card.jsx` was removed. GraphQL tests now seed reactions through `PUT /reactions/:postId/heart`. `server/tests/architecture/route-ownership.test.js` prevents these retired routes from being reintroduced.

### Backend Compatibility Files

- `server/src/modules/auth/*`
- `server/src/modules/purchases/*`
- flat board compatibility files `board.controller.js`, `board.routes.js`, `board.service.js`, `board.repository.js`, and `board.validation.js`
- `server/src/modules/social/reaction.service.js`
- `server/src/modules/social/reaction.repository.js`
- `server/src/modules/social/application/commands/RemoveHeart.js`
- `server/src/modules/files/*`
- `server/src/modules/posts/upload.middleware.js`

Evidence: searches found no runtime imports from `server/src/app.js`, module composition roots, GraphQL resolvers, REST routers, scripts, or current frontend code. Historical purchase migration code uses raw collections and does not import the legacy runtime purchase module.

### Frontend Files

- `client/src/component/explore/card.jsx`
- `client/src/component/explore/card.module.css`
- `client/src/component/explore/reaction.module.css`
- stale city CSS modules under `client/src/component/explore/villes/*`

Evidence: the app routes import city components that delegate to `FeedPage`; no route or component imported the removed generic card or stale city CSS modules.

### Dependencies

Removed client direct dependencies:

- `bootstrap`
- `react-bootstrap`
- `redux`
- `react-redux`
- `web-vitals`

Removed server direct dependency:

- `concurrently`

Evidence: source searches found no imports or package-script usage. `boxicons`, `react-cookie`, `env-cmd`, and `nodemon` remain because they have active imports or scripts.

## Retained Compatibility

- `POST /createPost` remains because current upload UI uses it.
- `POST /marketplace/purchases/manual` remains as a guarded development/test purchase flow.
- `GET /marketplace/purchases/mine`, `GET /marketplace/sales/mine`, and `GET /marketplace/download/:postId` remain active REST routes.
- Post DTO compatibility aliases such as `Heart` and `reactionCount` remain response-only where current UI fallback behavior or legacy anonymous counter preservation still requires them.
- `legacyReactionCount` remains on `Post` to preserve anonymous historical counter data without fabricating user-owned reactions.

## Historical Migrations

Migrations `001`, `002`, `003`, `004`, `005`, `006`, and `007` remain intact. Historical names such as `LIKE`, `Heart`, `likeCount`, `reactionCount`, `Reaction.type`, `Purchase`, `userID`, and `Post.name` are allowed in migration scripts and migration tests.

## Phase 4 Readiness

The active runtime now has one canonical Heart write route, current REST reads remain in place, and GraphQL Phase 3 read contracts are unchanged. Apollo Client and frontend GraphQL migration were not started.
