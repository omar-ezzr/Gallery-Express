# Phase 1 and Phase 2 Migration Notes

## Module Boundaries

The target dependency rule is:

```text
presentation -> application -> domain
infrastructure implements domain/application ports
modules communicate through public application APIs
no module imports another module's infrastructure
```

Temporary compatibility directories remain for `auth`, `posts`, `purchases`, and `files`. New public APIs use the bounded-context names:

- `identity`
- `catalog`
- `social`
- `boards`
- `marketplace`
- `media`

## Allowed Cross-Module Calls

Modules may call another module only through its `index.js` public API. They must not import another module's Mongoose model or repository.

Public APIs currently used:

- `identity`: `getUserById`, `getUsersByIds`, `userExists`, `getUsersByUsernameSearch`
- `catalog`: `getPostById`, `getPostsByIds`, `getPostOwnerId`, `postExists`, `getDownloadAssetMetadata`
- `social`: `toggleHeart`, `removeHeart`, `getReactionSummary`, `getReactionSummariesByPostIds`, `deleteUserReactions`, `deletePostReactions`
- `boards`: `getBoardsForProfile`, `deleteBoardsOwnedByUser`
- `marketplace`: `createOrder`, `markOrderPaymentProcessing`, `confirmPayment`, `grantLicence`, `getBuyerOrders`, `getSellerOrders`, `authorizeOriginalDownload`, `recordDownload`, `refundOrder`, `cancelOrder`
- `media`: `getOriginalFile`, preview/original asset helpers

## Legacy Field Mappings

| Legacy | Canonical |
| --- | --- |
| `admins` collection | `User` domain concept |
| `adminID` | `userId` |
| `password` | `passwordHash` |
| `Post.name` | `Post.city` |
| `Post.userID` | `Post.ownerId` |
| `LIKE` / `Heart` | `Reaction` + `heartCount` |
| `Purchase` | `Order` + `LicenceGrant` |
| string relationships | ObjectId relationships |
| `licenseType` | `licenceType` in marketplace domain |

New runtime marketplace writes use `orders` and `licence_grants`. The old `purchases` collection remains only as a deprecated migration and compatibility source for old data.

## Marketplace Lifecycle

Order statuses:

```text
pending -> payment_processing
payment_processing -> paid
payment_processing -> failed
pending -> cancelled
paid -> licence_granted
paid -> refunded
licence_granted -> refunded
```

`requires_review` is a terminal migration status for legacy records that do not prove payment.

Licence grant statuses:

```text
active
revoked
refunded
```

Only an active `LicenceGrant` authorizes a buyer download. Owners may download their own original through an explicit owner rule.

## Migration Order

Run:

```bash
cd server
npm run migrate:dry
npm run migrate
```

The runner executes:

1. `001-migrate-post-name-to-city`
2. `002-migrate-post-userID-to-ownerId`
3. `003-migrate-reaction-counters`
4. `004-migrate-board-object-ids`
5. `005-migrate-purchases-to-orders`
6. `006-single-choice-reactions`
7. `007-heart-only-reactions`

Run one migration with:

```bash
node scripts/migrate.js --name=001-migrate-post-name-to-city
```

## Rollback Strategy

These migrations copy or add canonical fields and do not delete legacy fields. Rollback is therefore operational: deploy the previous application version and keep using the old fields. If a migration partially fails, inspect `schema_migrations`, fix the data issue, and rerun the failed migration. Do not manually edit production documents without recording the repair.

## Fields Scheduled for Removal

- `adminID`
- `password`
- `Post.name`
- `Post.userID`
- `LIKE`
- `Heart`
- `Purchase` compatibility responses

## Compatibility REST Endpoints

Retained:

- `POST /createPost`
- development-only manual purchase route `/marketplace/purchases/manual`

Retired during the pre-Phase 4 cleanup because no active frontend caller or supported compatibility contract remained:

- `GET /Posts`
- `GET /Rabat`
- `GET /Casa`
- `GET /Marakkech`
- `PUT /updateLIKE/:id`
- `PUT /updateLIKEDecr/:id`
- `PUT /updateHeart/:id`
- `PUT /updateHeartDecr/:id`
- `DELETE /reactions/:postId/heart`

## Manual Purchase Security

`ENABLE_MANUAL_PURCHASES=false` by default. The manual endpoint:

- is unavailable in production;
- must be explicitly enabled in development/test;
- requires authentication;
- derives seller and amount from the post;
- uses an idempotency key;
- creates `Order` and `LicenceGrant` records through marketplace use cases;
- uses provider `development_manual`.

## Known Non-Reconstructable Data

Legacy `LIKE` and `Heart` counters do not store the user who reacted. The migration preserves their aggregate value in `legacyReactionCount` but does not fabricate `Reaction` documents or fake user ownership.

## Heart-only Reaction Model

The canonical Social invariant is:

```text
A user either has a Heart on a Post or does not.
```

A `Reaction` is a Heart/Favorite. `like` is no longer a product concept and is retained only in historical migrations or deprecated compatibility route names.

```text
one User + one Post = maximum one Reaction
```

The old unique index `{ userId, postId, type }` allowed one `like` document and one `heart` document for the same user/post because `type` made those keys different. The canonical unique index remains `{ userId, postId }`, and canonical `Reaction` documents no longer have `type`.

The only canonical Post reaction counter is:

```text
heartCount
```

`Reaction` documents remain the source of truth. Runtime writes reconcile `heartCount` from actual reactions. Compatibility response aliases may expose `Heart = heartCount`, but deprecated Like and old Heart REST routes are no longer registered.

Migration `006-single-choice-reactions` converts existing data to this model. For duplicate user/post reactions it keeps the latest `updatedAt`; if missing or tied it keeps the latest `createdAt`; if still tied it keeps the lexicographically latest `_id`. It removes extra duplicate reaction documents, drops the old `{ userId, postId, type }` index, creates `{ userId, postId }`, rebuilds `likeCount`, `heartCount`, and `reactionCount` from Reaction documents, supports dry-run and rerun/idempotency, and reports invalid or orphan references without deleting orphan records.

Migration `007-heart-only-reactions` converts the previous `like`/`heart` records into generic Heart/Favorite reactions by unsetting `Reaction.type`, preserving one reaction per user/post, keeping `{ userId, postId }`, rebuilding `Post.heartCount`, and unsetting obsolete canonical `likeCount` and `reactionCount`. It does not fabricate ownership from anonymous legacy counters.

## Why GraphQL Was Not Added

Phase 1 and Phase 2 are REST modular-monolith migration phases. GraphQL, Apollo, and related Phase 3 concerns are intentionally excluded to keep deployment and behavior stable.

## Phase 3 Entry Criteria

Do not start Phase 3 until:

- all migrations have run successfully in staging;
- old clients no longer depend on `adminID`, `userID`, `name`, `LIKE`, or `Heart`;
- module imports are audited for direct infrastructure dependencies;
- backend and frontend tests pass in CI.
