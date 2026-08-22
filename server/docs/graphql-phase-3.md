# GraphQL Phase 3

GraphQL is added beside REST as a read-only presentation layer for screens that need composed data. REST remains the owner for uploads, binary downloads, webhooks, health checks, metrics, authentication routes, and existing compatibility routes.

Endpoint:

```text
POST /graphql
```

Implemented GraphQL operations:

- `feed`
- `post`
- `myBoards`
- `board`
- `myPurchases`
- `mySales`

Operations that remain REST:

- `POST /api/uploads/photos`
- `POST /createPost`
- `GET /api/downloads/:grantId`
- `GET /marketplace/download/:postId`
- `POST /api/webhooks/payments/:provider`
- `GET /health`
- `GET /health/live`
- `GET /health/ready`
- `GET /metrics`

Authentication uses the same JWT verifier as REST. Public queries are `feed` and `post`. Authenticated queries derive identity from the Bearer token in GraphQL context and do not trust user IDs from arguments.

Schema ownership:

- Identity owns `User`.
- Catalog owns `feed`, `post`, `Post`, `PostConnection`, `PostEdge`, `FeedInput`, `PageInfo`, and `Listing`.
- Social owns `ReactionSummary`.
- Boards owns `myBoards`, `board`, `Board`, `SavedPost`, and board visibility.
- Marketplace owns `myPurchases`, `mySales`, `Order`, `Money`, and `LicenceGrant`.

Cursor policy:

- Feed ordering is `createdAt` descending, then `_id` descending.
- Cursors are opaque Base64 JSON payloads containing `createdAt` and `id`.
- Malformed cursors are rejected with `BAD_USER_INPUT`.

DataLoader strategy:

- `UserLoader` batches Identity user lookups.
- `ReactionSummaryLoader` batches post reaction summaries per request.
- `PostLoader` batches nested post lookups for boards and orders.
- `BoardLoader` batches board details and enforces existing board query rules.
- `LicenceGrantLoader` batches order-to-grant lookup.
- `ListingLoader` maps listing information from the parent Post DTO because listing data still lives on Post.

Error policy:

- Application errors map to GraphQL `extensions.code`.
- Supported codes include `UNAUTHENTICATED`, `FORBIDDEN`, `BAD_USER_INPUT`, `NOT_FOUND`, `CONFLICT`, and `INTERNAL_SERVER_ERROR`.
- Unexpected errors are logged with a request ID and returned without stack traces or internals.

Query safety:

- Maximum depth comes from `GRAPHQL_MAX_DEPTH`.
- Maximum complexity comes from `GRAPHQL_MAX_COMPLEXITY`.
- Page size is capped by `GRAPHQL_MAX_PAGE_SIZE`.
- The interactive IDE and introspection follow validated GraphQL configuration and are disabled by default in production.

Private-field restrictions:

- GraphQL never exposes `password`, `passwordHash`, `originalFilePath`, private storage paths, `paymentReference`, or payment-provider internals.

## Heart-only Reaction Model

GraphQL reads expose the Social Heart/Favorite summary. The invariant is one `Reaction` document per user/post. A user either has a Heart on a Post or does not. `like` is no longer a product concept.

The old `{ userId, postId, type }` unique index allowed Like and Heart to coexist for one user/post because `type` made the two records distinct unique keys. Persistence now uses `{ userId, postId }`, and canonical Reaction documents do not have `type`.

The GraphQL contract is:

```graphql
type ReactionSummary {
  heartCount: Int!
  reactedByCurrentUser: Boolean!
}
```

Counts are the same for anonymous and authenticated users; only `reactedByCurrentUser` depends on the authenticated request user. `ReactionSummaryLoader` batches multiple post IDs into one Social application query and remains request-scoped to avoid leaking user reaction state.

Redis is not added in this phase because DataLoader provides request-scoped batching without introducing shared cache invalidation. RabbitMQ is not added because Phase 3 does not introduce async workflows or events. React is not migrated because Phase 3 adds the server-side GraphQL API beside existing REST only.

Phase 4 prerequisites:

- Decide which frontend screens, if any, should consume GraphQL.
- Define mutation boundaries separately.
- Keep REST-owned uploads, downloads, webhooks, health checks, and metrics out of GraphQL.

Example feed query:

```graphql
query Feed {
  feed(input: { first: 20, city: "Rabat" }) {
    edges {
      cursor
      node {
        id
        city
        previewUrl
        owner {
          id
          username
        }
        reactionSummary {
          heartCount
          reactedByCurrentUser
        }
      }
    }
    pageInfo {
      hasNextPage
      endCursor
    }
    totalCount
  }
}
```

Example boards query:

```graphql
query MyBoards {
  myBoards {
    id
    title
    visibility
  }
}
```
