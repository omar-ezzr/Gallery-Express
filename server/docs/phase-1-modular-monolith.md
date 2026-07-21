# Phase 1 Modular Monolith

## 1. Before Architecture

The backend concentrated routing, validation, MongoDB queries, filesystem writes, authentication, and HTTP responses in `server/server.js`. Models lived under `server/models`, and auth middleware lived under `server/middleware`.

## 2. After Architecture

The backend is one Express application with modules under `server/src/modules`. `server/server.js` remains only as a compatibility startup file. Models, controllers, services, route declarations, validation, and file storage now have separate responsibilities.

## 3. Dependency Direction

Routes call controllers. Controllers call services. Services coordinate repositories and file storage. Repositories call Mongoose models. Models do not import application logic. Shared middleware and errors are depended on by modules, not the other way around.

## 4. Request Flow Example

For `POST /boards/:boardId/save/:postId`:

1. Route attaches JWT auth and parameter validation.
2. Controller reads params and `req.user.id`.
3. Service verifies board ownership, verifies the post exists, and handles duplicate-save behavior.
4. Repository performs Mongoose reads/writes.
5. Controller returns the legacy response shape.

## 5. Post Upload Flow

`POST /createPost` authenticates the user, accepts a single `articleImage`, validates form fields, writes a generated public preview filename and generated private original filename, then creates the post with `userID` from the JWT. If database creation fails, written files are removed.

## 6. Purchase/Download Flow

Manual purchase creation reads only `postId` from the client. The post record supplies seller, amount, currency, and license. Original download loads the private post data, checks owner or completed purchase authorization, verifies the file exists under the private originals directory, updates `downloadedAt` for purchasers, then streams the file.

## 7. Security Boundaries

- JWT subject is the only trusted user identity.
- CORS is configured from `CLIENT_ORIGIN`.
- `originalFilePath` is excluded from public post, board, purchase, and sales responses.
- File paths are reduced to safe basenames before private path resolution.
- Uploads use generated filenames, a 5 MB limit, and image MIME checks.
- Unknown errors are converted to HTTP 500 without stack traces in production.

## 8. Deferred Work

- Per-user reaction records to prevent repeated likes/hearts.
- Real payment provider integration.
- Moving public previews out of the React public folder behind an asset service or CDN.
- Optional cloud storage provider behind the file-storage service boundary.
- Non-destructive data migration scripts if future schema changes require them.
