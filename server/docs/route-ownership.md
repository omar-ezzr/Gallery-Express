# Route Ownership

Method | Path | Canonical module | Compatibility alias
--- | --- | --- | ---
POST | `/graphql` | Shared GraphQL presentation layer | None
POST | `/register` | Identity | Legacy Auth path preserved by Identity presentation
POST | `/login` | Identity | Legacy Auth path preserved by Identity presentation
GET | `/users/:id/profile` | Identity | Legacy Auth profile path preserved by Identity presentation
PATCH | `/users/me/profile` | Identity | Legacy Auth profile path preserved by Identity presentation
GET | `/posts` | Catalog | None
GET | `/posts/:id` | Catalog | None
POST | `/createPost` | Catalog | Legacy create-post alias
PUT | `/reactions/:postId/heart` | Social | None
POST | `/boards` | Boards | None
GET | `/boards/mine` | Boards | None
GET | `/boards/:id` | Boards | None
PUT | `/boards/:id` | Boards | None
DELETE | `/boards/:id` | Boards | None
POST | `/boards/:boardId/save/:postId` | Boards | None
DELETE | `/boards/:boardId/save/:postId` | Boards | None
POST | `/marketplace/purchases/manual` | Marketplace | Legacy purchases path backed by `Order` and `LicenceGrant`
GET | `/marketplace/purchases/mine` | Marketplace | Legacy purchases path backed by `Order`
GET | `/marketplace/sales/mine` | Marketplace | Legacy sales path backed by `Order`
GET | `/marketplace/download/:postId` | Marketplace | Legacy download path authorized by `LicenceGrant`

## Retired Routes

Method | Path | Reason
--- | --- | ---
GET | `/Posts` | Replaced by canonical `GET /posts`; no active frontend caller remains.
GET | `/Rabat` | Replaced by canonical `GET /posts?city=Rabat`; no active frontend caller remains.
GET | `/Casa` | Replaced by canonical `GET /posts?city=Casa`; no active frontend caller remains.
GET | `/Marakkech` | Replaced by canonical `GET /posts?city=Marakkech`; no active frontend caller remains.
PUT | `/updateLIKE/:id` | Like is no longer a product concept; canonical Heart toggle is `PUT /reactions/:postId/heart`.
PUT | `/updateLIKEDecr/:id` | Like is no longer a product concept; canonical Heart toggle is `PUT /reactions/:postId/heart`.
PUT | `/updateHeart/:id` | Replaced by canonical Heart toggle route.
PUT | `/updateHeartDecr/:id` | Replaced by canonical Heart toggle route.
DELETE | `/reactions/:postId/heart` | Replaced by idempotent state-derived Heart toggle route.

## GraphQL Root Query Ownership

Root query | Canonical module
--- | ---
`feed` | Catalog
`post` | Catalog
`myBoards` | Boards
`board` | Boards
`myPurchases` | Marketplace
`mySales` | Marketplace
