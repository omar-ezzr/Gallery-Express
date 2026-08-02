# Server Dependency Security Cleanup

Date: 2026-08-02

## Original Audit

- `npm audit`: 8 vulnerabilities: 1 low, 6 high, 1 critical.
- `npm audit --omit=dev`: 8 vulnerabilities: 1 low, 6 high, 1 critical.

Initial high and critical production findings:

- `brace-expansion@1.1.15` through `nodemon@2.0.22 -> minimatch@3.1.5`.
- `semver@7.0.0` through `nodemon@2.0.22 -> simple-update-notifier@1.1.0`.
- `tar@6.2.1` through `bcrypt@5.1.1 -> @mapbox/node-pre-gyp@1.0.11`.

Initial low production finding:

- `body-parser@1.20.5` through `express@4.22.2`.

## Dependency Changes

Direct dependency updates:

- `bcrypt`: `^5.1.0` to `^6.0.0`.
- `express`: `^4.18.2` to `^4.22.2`.

Moved to `devDependencies`:

- `concurrently`: `^8.2.0` in dependencies to `^8.2.2` in devDependencies.
- `env-cmd`: `^10.1.0` in dependencies to `^10.1.0` in devDependencies.
- `nodemon`: `^2.0.22` in dependencies to `^3.1.14` in devDependencies.

Script changes:

- `start`: changed from `env-cmd -f data.env nodemon server.js` to `node server.js`.
- `dev`: changed to `env-cmd -f data.env nodemon server.js`.

Transitive fixes:

- `body-parser`: `1.20.5` to `1.20.6`.
- `brace-expansion`: `1.1.15` to `1.1.18`.
- `simple-update-notifier`: `1.1.0` to `2.0.0`.
- Removed the `bcrypt@5` install chain containing `@mapbox/node-pre-gyp` and vulnerable `tar`.

No npm overrides were added.

## Body Parser

`body-parser` was not directly declared or imported by source code. It is pulled through Express.

The application continues to use Express middleware, now with explicit request-size limits:

- `express.json({ limit: "100kb" })`
- `express.urlencoded({ extended: true, limit: "100kb" })`

Malformed JSON is handled as a controlled `400` response. Oversized JSON is rejected with `413`.

## bcrypt

Native `bcrypt` was upgraded from `5.1.1` to `6.0.0`.

The project runs on Node `v20.20.2`; `bcrypt@6.0.0` declares `node >= 18`.

The application still uses async hashing and verification:

- `await passwordHasher.hash(...)`
- `await passwordHasher.compare(...)`

Regression tests verify:

- registration stores a bcrypt hash, not plaintext;
- login verifies the hash;
- invalid password is rejected;
- existing bcrypt hashes remain verifiable;
- password hashes are not returned by login responses.

## Tests

Server:

- `npm test`: passed, 22 suites, 62 tests.

Added coverage:

- authentication hashing and login verification;
- existing bcrypt hash compatibility;
- valid REST JSON body parsing;
- valid GraphQL JSON body parsing;
- malformed JSON rejection;
- oversized JSON rejection;
- URL-encoded body parsing;
- multipart upload behavior and file validation.

Runtime checks:

- `npm start` launched with an isolated MongoMemoryServer.
- `GET /health`: `200`.
- `POST /graphql`: `200`.
- malformed JSON to `/register`: `400`.
- oversized JSON to `/register`: `413`.

Production-only dependency validation:

- `npm install --omit=dev`: passed.
- `npm ls --omit=dev`: valid runtime tree.
- `npm audit --omit=dev`: found 0 vulnerabilities.

## Final Audit

Server production audit:

- `npm audit --omit=dev`: found 0 vulnerabilities.

Server full audit:

- `npm audit`: found 0 vulnerabilities.

## Remaining Findings

No server production, development-only, test-only, or CLI-only vulnerabilities remain in npm audit output.

`multer@1.4.5-lts.2` emits an install-time deprecation warning recommending future migration to Multer 2.x, but npm audit reports no current vulnerability for the installed tree after cleanup.

## Why `npm audit fix --force` Was Not Used

The cleanup used reviewed direct upgrades, dependency classification, and `npm audit fix` without `--force`. Forced audit fixes were avoided because they can introduce breaking or unrelated changes without validating application behavior.

## Phase 4 Readiness

Server high and critical production vulnerabilities are resolved. Server tests pass, runtime checks pass, and client regression checks should remain the final gate before Phase 4 begins.
