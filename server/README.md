# SanpGallery Backend

SanpGallery remains one deployable Express application. Phase 1 refactors the backend from a single `server.js` file into a modular monolith under `server/src` while preserving the existing API and MongoDB collections.

## Structure

- `src/app.js`: builds the Express app, middleware, routes, 404, and error handler.
- `src/server.js`: validates env, connects MongoDB, starts HTTP, and handles shutdown.
- `src/config`: environment, database, CORS, and storage paths.
- `src/shared`: typed errors, async middleware, auth middleware, validation helpers.
- `src/modules/auth`: registration, login, JWT creation, `User` model mapped to the existing `admins` collection.
- `src/modules/posts`: feeds, post detail, uploads, reactions, post model.
- `src/modules/boards`: boards, board ownership, saved posts.
- `src/modules/purchases`: manual purchase simulation, purchase/sales history, original download authorization.
- `src/modules/files`: local filesystem storage for public previews and private originals.

Legacy files such as `server/server.js` and `server/models/*.js` are retained as compatibility entry points/re-exports.

## Environment

Copy `.env.example` to `data.env` for local development.

Required:

- `MONGO_URL`
- `SECRET`
- `PORT`
- `CLIENT_ORIGIN`
- `NODE_ENV`

`MONGO_URL` and `SECRET` fail startup when missing. `SECRET` must be at least 8 characters. CORS allows only `CLIENT_ORIGIN` in production; development also permits non-browser/no-origin requests.

## Commands

```bash
npm install
npm start
npm test
npm run test:watch
npm run test:integration
```

Tests use `mongodb-memory-server` and do not connect to production MongoDB.

## Authentication

`POST /register` creates a user in the existing `admins` collection. `POST /login` returns:

```json
{ "token": "...", "adminID": "...", "userId": "..." }
```

`adminID` is retained for compatibility. New code should prefer `userId`. Protected routes require `Authorization: Bearer <token>`. Server authorization decisions use `req.user.id` from the verified JWT, not client-supplied user IDs.

## Upload Flow

`POST /createPost` accepts multipart field `articleImage` with image MIME types only and a 5 MB maximum. The file-storage service writes:

- public preview: `client/public/explore/<generated-name>`
- private original: `server/private/uploads/originals/<generated-name>`

Stored names are generated. The original path is never returned by public post APIs.

## Boards

Boards are owned by `ownerId` from the authenticated JWT. Private boards are visible only to owners. Saving posts uses a compound unique index on `boardId`, `postId`, and `userId`; duplicate saves return the legacy `alreadySaved: true` response.

## Purchases And Downloads

Manual purchases are still a development simulation. The server reads seller, amount, currency, and license from the post record. Buyers cannot purchase their own posts. Purchase history is scoped to the authenticated buyer; sales history is scoped to the authenticated seller.

Original download is allowed when the authenticated user owns the post or has a completed purchase.

## Current API Routes

Public:

- `GET /Posts`
- `GET /Rabat`
- `GET /Casa`
- `GET /Marakkech`
- `GET /posts?city=&search=&page=&limit=`
- `GET /posts/:id`
- `POST /register`
- `POST /login`
- `PUT /updateLIKE/:id`
- `PUT /updateLIKEDecr/:id`
- `PUT /updateHeart/:id`
- `PUT /updateHeartDecr/:id`

JWT required:

- `POST /createPost`
- `POST /boards`
- `GET /boards/mine`
- `GET /boards/:id`
- `PUT /boards/:id`
- `DELETE /boards/:id`
- `POST /boards/:boardId/save/:postId`
- `DELETE /boards/:boardId/save/:postId`
- `POST /marketplace/purchases/manual`
- `GET /marketplace/purchases/mine`
- `GET /marketplace/sales/mine`
- `GET /marketplace/download/:postId`

Compatibility routes retained:

- `/Posts`, `/Rabat`, `/Casa`, `/Marakkech`
- `/createPost`
- `/updateLIKE*`, `/updateHeart*`
- login `adminID`

## Known Limitations

- Reactions are counter-only and still allow repeated reactions.
- Manual purchases are not a real payment provider.
- Public previews still write to `client/public/explore` for current frontend compatibility.
- No destructive migrations are included in Phase 1.
