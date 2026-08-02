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
GET | `/Posts` | Catalog | Legacy feed alias
GET | `/Rabat` | Catalog | Legacy city feed alias
GET | `/Casa` | Catalog | Legacy city feed alias
GET | `/Marakkech` | Catalog | Legacy city feed alias
POST | `/createPost` | Catalog | Legacy create-post alias
PUT | `/updateLIKE/:id` | Social | Legacy reaction alias mapping LIKE to `like`
PUT | `/updateLIKEDecr/:id` | Social | Legacy reaction alias mapping LIKE decrement to remove `like`
PUT | `/updateHeart/:id` | Social | Legacy reaction alias mapping Heart to `like`
PUT | `/updateHeartDecr/:id` | Social | Legacy reaction alias mapping Heart decrement to remove `like`
PUT | `/reactions/:postId` | Social | None
DELETE | `/reactions/:postId` | Social | None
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

## GraphQL Root Query Ownership

Root query | Canonical module
--- | ---
`feed` | Catalog
`post` | Catalog
`myBoards` | Boards
`board` | Boards
`myPurchases` | Marketplace
`mySales` | Marketplace
