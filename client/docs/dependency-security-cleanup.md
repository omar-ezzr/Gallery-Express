# Client Dependency Security Cleanup

Date: 2026-08-02

## Original Audit Counts

- `npm audit`: 41 vulnerabilities: 13 low, 7 moderate, 21 high.
- `npm audit --omit=dev`: 41 vulnerabilities: 13 low, 7 moderate, 21 high.

The production audit was initially polluted by Create React App and Testing Library packages being listed in `dependencies`.

## Removed Packages

- Removed `react-file-base64@1.0.3`.

`react-file-base64` was not imported or used anywhere under `client/src`, so no upload implementation was replaced. Removing it also removed the vulnerable old React chain:

`react-file-base64 -> react@15.7.0 -> fbjs -> isomorphic-fetch -> node-fetch@1.7.3`

## Updated Direct Dependencies

- `react-cookie`: `^4.1.1` to `^8.1.2` (`react-cookie@8.1.2` installed).
- `react-router-dom`: `^6.14.1` to `^6.30.4` (`react-router-dom@6.30.4` installed).

`react-router-dom@6.30.4` is the newest React Router 6 version available from npm. The audit fix for the remaining React Router advisory requires `react-router-dom@7.18.2`, which is a major-version migration and was intentionally not performed in this cleanup.

## Moved Development Dependencies

Moved these from `dependencies` to `devDependencies`:

- `@testing-library/jest-dom`: `^5.16.5` to `^5.17.0`.
- `@testing-library/react`: `^13.4.0` to devDependencies, installed `13.4.0`.
- `@testing-library/user-event`: `^13.5.0` to devDependencies, installed `13.5.0`.
- `react-scripts`: `^5.0.1` to devDependencies, installed `5.0.1`.

Runtime libraries such as `react`, `react-dom`, `react-router-dom`, and `react-cookie` remained in `dependencies`.

## Source Changes

- Added `CookiesProvider` at the app root because `react-cookie@8` requires it.
- Updated logout to call `removeCookie("token")` instead of overwriting `token` with an empty value.
- Added focused tests for login token storage and logout token removal.

No GraphQL frontend migration was started.

## Runtime Vulnerabilities Fixed

- Removed `node-fetch@1.7.3` high-severity chain by removing unused `react-file-base64`.
- Fixed `cookie <0.7.0` chain by upgrading `react-cookie` to `8.1.2`, which installs `universal-cookie@8.1.2` and `cookie@1.1.1`.
- Moved CRA/Jest build and test tooling out of runtime dependencies, so their findings no longer appear in `npm audit --omit=dev`.

## Remaining Runtime Vulnerabilities

`npm audit --omit=dev` reports 2 moderate vulnerabilities:

- `react-router` / `react-router-dom`
- Severity: moderate
- Dependency chain: root `react-router-dom@6.30.4 -> react-router@6.30.4`
- Classification: runtime
- Safe fix available: no compatible React Router 6 fix is available in npm metadata. The audit fix requires `react-router-dom@7.18.2`.
- Reason it remains: React Router 7 is a major migration and was explicitly out of scope.
- Future remediation: perform a dedicated React Router 7 migration or apply a future React Router 6 patch if one is released.

There are 0 high and 0 critical runtime vulnerabilities in the client production audit.

## Remaining Development-Only Vulnerabilities

The complete `npm audit` reports 30 vulnerabilities: 9 low, 7 moderate, 14 high. These are development-only after moving CRA/test packages to `devDependencies`.

- `@tootallnate/once` via `http-proxy-agent -> jsdom -> jest-environment-jsdom -> jest`: test-only. Safe fix is not available without moving off CRA's bundled Jest tree.
- `nth-check` via `svgo -> @svgr/webpack -> react-scripts`: build-only. Audit suggests `react-scripts@0.0.0`, which is invalid/breaking.
- `postcss` via `resolve-url-loader -> react-scripts`: build-only. Audit suggests `react-scripts@0.0.0`, which is invalid/breaking.
- `serialize-javascript` via `css-minimizer-webpack-plugin` and `rollup-plugin-terser/workbox-build -> react-scripts`: build-only. Audit suggests `react-scripts@0.0.0`, which is invalid/breaking.
- `underscore` via `jsonpath -> bfj -> react-scripts`: build-only. `npm audit fix` did not resolve it within CRA.
- `uuid` via `sockjs -> webpack-dev-server -> react-scripts`: development-server-only. Audit suggests `react-scripts@0.0.0`, which is invalid/breaking.

## Why `npm audit fix --force` Was Not Used

`npm audit fix --force` would install breaking or invalid changes, including `react-scripts@0.0.0` and `react-router-dom@7.18.2`. This cleanup intentionally used only non-force npm operations.

## Why Vite Migration Was Not Included

Moving from Create React App to Vite would replace the build system and require broader application validation. That is a separate migration and was explicitly out of scope for this security cleanup.

## Exact Final Audit Results

Client production audit:

- `npm audit --omit=dev`: 2 moderate vulnerabilities, 0 high, 0 critical.

Client full audit:

- `npm audit`: 30 vulnerabilities: 9 low, 7 moderate, 14 high.

Server production audit regression check:

- `npm audit --omit=dev`: 8 vulnerabilities: 1 low, 6 high, 1 critical.
- These server findings pre-existed this client cleanup scope and were not modified here.

## Verification

- `npm test -- --watchAll=false`: passed, 4 suites, 13 tests.
- `npm run build`: passed, production build compiled successfully.
- `npm audit fix`: run without `--force`.
- `rm -rf node_modules && npm install`: completed using the existing lockfile.
- Server `npm test`: passed, 21 suites, 58 tests.

## Phase 4 Readiness

Client dependency cleanup is ready for Phase 4 from the frontend side: no high or critical production vulnerabilities remain in the client audit, tests pass, and production build passes.

Overall Phase 4 preflight is blocked until the server production audit findings are addressed or explicitly accepted, because `server npm audit --omit=dev` still reports high and critical vulnerabilities.
