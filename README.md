# SanpGallery

SanpGallery is a MERN photo-discovery and marketplace platform focused on travel photography.

The project started as a simple Instagram-like gallery and has been progressively restructured into a production-oriented **DDD-inspired modular monolith**.

The platform currently supports photo discovery, boards, Heart reactions, marketplace orders, licence-based original downloads, REST APIs, and a GraphQL read API.

---

## Current Status

```text
Phase 1 — Modular Monolith                 COMPLETE
Phase 2 — Domain Model                     COMPLETE
Phase 3 — GraphQL Backend                  COMPLETE
Security Cleanup                           COMPLETE
Heart-only Reaction Refactor               COMPLETE
Pre-Phase 4 Cleanup                        COMPLETE

Phase 4 — React + Apollo Client             NEXT
```

Current verification:

```text
Server tests:       24 suites / 70 tests passing
Server npm audit:   0 vulnerabilities

Client tests:       5 suites / 20 tests passing
Client build:       successful
Client high/critical vulnerabilities: 0
```

---

# Technology Stack

## Frontend

* React 18
* React Router 6
* Axios
* React Cookie
* CSS Modules
* GraphQL frontend integration planned with Apollo Client in Phase 4

## Backend

* Node.js
* Express
* MongoDB
* Mongoose
* GraphQL
* `graphql-http`
* DataLoader
* JWT
* bcrypt
* Zod
* Multer

## Architecture

* DDD-inspired Modular Monolith
* Domain / Application / Infrastructure / Presentation separation
* REST + GraphQL hybrid API
* Repository abstraction
* Request-scoped GraphQL DataLoaders
* Database migrations
* Architecture tests

---

# Architecture

The backend remains one deployable application.

```text
React
  |
  | REST
  | GraphQL
  v
Express Modular Monolith
  |
  +-- Identity
  +-- Catalog
  +-- Social
  +-- Boards
  +-- Marketplace
  +-- Media
  |
MongoDB
```

The project intentionally does **not** use microservices yet.

Each major backend module follows approximately:

```text
module/
├── domain/
├── application/
├── infrastructure/
├── presentation/
└── index.js
```

Responsibilities are separated so that:

```text
Presentation
    ↓
Application
    ↓
Domain

Infrastructure
    ↓
Repository contracts
```

Controllers and GraphQL resolvers do not directly access Mongoose models.

Cross-module communication goes through module public APIs.

---

# Backend Modules

## Identity

Responsible for:

* User registration
* Authentication
* Password hashing
* JWT handling
* Account information

Canonical identity concept:

```text
User
```

Legacy `Admin` terminology is no longer the canonical domain concept.

---

## Catalog

Responsible for:

* Posts/photos
* Feed
* Post details
* City filtering
* Search
* Photo metadata
* Public preview information

Canonical Post concepts include:

```text
city
ownerId
heartCount
preview image
original private image
```

---

## Social

Responsible for reactions.

The product now has only one reaction:

```text
Heart / Favorite
```

There is no active Like concept.

Invariant:

```text
One User + One Post = Zero or One Heart
```

Reaction persistence:

```text
Reaction
├── userId
├── postId
├── createdAt
└── updatedAt
```

Unique index:

```text
userId + postId
```

The Post contains a denormalized:

```text
heartCount
```

while Reaction documents remain the source of truth.

---

## Boards

Responsible for:

* Board creation
* Board visibility
* Saved posts
* Board details
* User board lists

`SavedPost` remains separate from the Board document rather than storing large arrays inside Board.

---

## Marketplace

Responsible for the photo marketplace.

Canonical marketplace concepts:

```text
Order
LicenceGrant
Money
```

Legacy `Purchase` is no longer the runtime source of truth.

Typical lifecycle:

```text
pending
    ↓
payment_processing
    ↓
paid
    ↓
licence_granted
```

Additional states may include:

```text
failed
cancelled
refunded
requires_review
```

Money is stored using integer minor units.

Example:

```text
150.00 MAD
→
15000
```

---

## Media

Responsible for:

* Public preview assets
* Private original files
* Protected file access
* Upload handling

Original-resolution files are not intended to be exposed directly through public URLs.

Object storage and real image processing are planned for Phase 5.

---

# REST and GraphQL

SanpGallery intentionally uses a hybrid API.

## GraphQL

GraphQL is used for application read data.

Endpoint:

```text
POST /graphql
```

Current root queries:

```graphql
feed
post
myBoards
board
myPurchases
mySales
```

Example:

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

---

# GraphQL Features

The GraphQL layer currently includes:

* Cursor pagination
* JWT request context
* Request-scoped DataLoader
* Authentication
* Board authorization
* GraphQL error mapping
* Query depth limits
* Query complexity limits
* Maximum page-size limits

Private information is not exposed through GraphQL.

Examples of excluded fields:

```text
passwordHash
originalFilePath
private storage paths
paymentReference
```

---

# DataLoader

GraphQL uses request-scoped DataLoaders to prevent N+1 queries.

Examples include:

```text
UserLoader
ReactionSummaryLoader
PostLoader
BoardLoader
LicenceGrantLoader
ListingLoader
```

Instead of:

```text
1 query for posts
20 queries for owners
20 queries for reactions
```

the application batches related lookups.

---

# REST API

REST remains intentionally used for commands and file-oriented operations.

Important REST responsibilities include:

```text
Authentication
Uploads
Protected downloads
Heart writes
Board writes
Marketplace actions
Health checks
Payment/webhook operations
```

---

## Authentication

Examples:

```text
POST /register
POST /login
```

JWT authentication is used for protected operations.

The backend derives the authenticated user from the verified JWT rather than trusting a user ID provided by the browser.

---

## Posts

Canonical feed:

```text
GET /posts
```

Filtering example:

```text
GET /posts?city=Rabat
```

Create post compatibility endpoint:

```text
POST /createPost
```

The old routes:

```text
GET /Posts
GET /Rabat
GET /Casa
GET /Marakkech
```

have been removed.

---

## Heart Reaction

Canonical route:

```text
PUT /reactions/:postId/heart
```

Behavior:

```text
No Heart
   ↓ click
Heart created
heartCount + 1
```

Click again:

```text
Heart exists
   ↓ click
Heart removed
heartCount - 1
```

Example response:

```json
{
  "heartCount": 12,
  "reactedByCurrentUser": true
}
```

The old Like and Heart increment/decrement routes have been removed.

---

# Heart UI

Posts display one Heart action.

Inactive:

```text
♡ 12
```

Active:

```text
♥ 13
```

When activated:

* the Heart becomes filled;
* it becomes red;
* a short pop animation is played;
* only the Heart count changes.

The Heart button supports:

```text
aria-pressed
```

and reduced-motion preferences.

---

# GraphQL Reaction Contract

```graphql
type ReactionSummary {
  heartCount: Int!
  reactedByCurrentUser: Boolean!
}
```

Example:

```json
{
  "heartCount": 15,
  "reactedByCurrentUser": true
}
```

---

# Database Migrations

Database changes are managed through ordered migrations.

Current migration chain:

```text
001 — Post.name → city
002 — Post.userID → ownerId
003 — legacy reaction counter migration
004 — Board relationship ObjectIds
005 — Purchase → Order / LicenceGrant
006 — single-choice reaction migration
007 — Heart-only reaction migration
```

Run a safe dry-run:

```bash
cd server
npm run migrate:dry
```

Migrations are designed to be:

* ordered;
* repeatable;
* idempotent;
* dry-run capable;
* safe against partially migrated data.

Historical migrations must not be deleted even when their old field names are no longer used by the runtime.

---

# Project Structure

A simplified structure:

```text
Gallery Travel/
│
├── client/
│   ├── public/
│   ├── src/
│   │   ├── api/
│   │   ├── component/
│   │   └── App.js
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── app.js
│   │   ├── config/
│   │   ├── shared/
│   │   │   ├── auth/
│   │   │   ├── errors/
│   │   │   ├── middleware/
│   │   │   ├── validation/
│   │   │   └── presentation/
│   │   │       └── graphql/
│   │   │
│   │   └── modules/
│   │       ├── identity/
│   │       ├── catalog/
│   │       ├── social/
│   │       ├── boards/
│   │       ├── marketplace/
│   │       └── media/
│   │
│   ├── scripts/
│   │   ├── migrate.js
│   │   └── migrations/
│   │
│   ├── tests/
│   │   ├── architecture/
│   │   ├── graphql/
│   │   └── migrations/
│   │
│   └── package.json
│
└── README.md
```

---

# Installation

Clone the repository:

```bash
git clone https://github.com/omar-ezzr/Gallery-Express.git
```

Enter the project:

```bash
cd Gallery-Express
```

---

# Server Setup

```bash
cd server
npm install
```

Configure the required environment values for your local environment.

At minimum, the server requires a MongoDB connection and authentication configuration.

Do not commit:

```text
.env
data.env
database credentials
JWT secrets
private storage credentials
```

Start development server:

```bash
npm run dev
```

Production-style start:

```bash
npm start
```

---

# Client Setup

Open another terminal:

```bash
cd client
npm install
```

Start React:

```bash
npm start
```

---

# MongoDB

For the local Docker MongoDB container used by the project:

```bash
docker start sanpgallery-mongo
```

Check:

```bash
docker ps
```

Then start the server.

---

# Testing

## Server

```bash
cd server
npm test
```

Current baseline:

```text
24 suites
70 tests
```

---

## Client

```bash
cd client
npm test -- --watchAll=false
```

Current baseline:

```text
5 suites
20 tests
```

---

# Production Build

```bash
cd client
npm run build
```

Expected:

```text
Compiled successfully
```

---

# Security Audit

Server:

```bash
cd server
npm audit
```

Current result:

```text
0 vulnerabilities
```

Client production security gate:

```bash
cd client
npm audit --omit=dev --audit-level=high
```

Current result:

```text
0 high
0 critical
```

There are known moderate React Router 6 advisories. Migrating to React Router 7 is intentionally treated as a separate task.

Do not use:

```bash
npm audit fix --force
```

without carefully reviewing breaking dependency upgrades.

---

# Architecture Tests

Architecture tests protect module boundaries.

They verify rules such as:

```text
Domain must not depend on Infrastructure
Application must not depend on Presentation
GraphQL resolvers must not query Mongoose
Modules must not import another module's repositories/models
Retired routes must not silently return
```

They also protect against duplicate route registrations.

---

# Current Cleanup Status

A dedicated pre-Phase 4 cleanup removed obsolete code.

Results:

```text
Routes removed:              9
Direct dependencies removed: 6
Files changed:               78
Insertions:                  646
Deletions:                   2454
```

Removed legacy routes include:

```text
GET /Posts
GET /Rabat
GET /Casa
GET /Marakkech

PUT /updateLIKE/:id
PUT /updateLIKEDecr/:id
PUT /updateHeart/:id
PUT /updateHeartDecr/:id

DELETE /reactions/:postId/heart
```

The canonical Heart route remains:

```text
PUT /reactions/:postId/heart
```

---

# What Remains REST

Even after GraphQL adoption, REST will intentionally remain for:

```text
Uploads
Original image downloads
Heart writes
Board writes
Checkout
Authentication
Payment webhooks
Health endpoints
Metrics
```

GraphQL is not intended to replace every REST endpoint.

---

# Roadmap

## Phase 4 — Apollo Client

Next phase.

Migrate React read operations from REST to GraphQL.

Order:

```text
1. Apollo Client foundation
2. Post Detail
3. Feed
4. Boards
5. Purchases
6. Sales
```

REST writes remain during this phase.

---

## Phase 5 — Object Storage & Image Processing

Introduce real object storage.

Local development:

```text
MinIO
```

Future asset structure:

```text
originals/
previews/
thumbnails/
watermarked/
```

Add:

* compressed previews;
* thumbnails;
* watermarks;
* real image validation.

Image processing remains synchronous initially.

---

## Phase 6 — RabbitMQ & Transactional Outbox

Add RabbitMQ only after synchronous image and marketplace workflows are stable.

Potential asynchronous workflows:

```text
PhotoUploaded
ImageProcessing
Notification delivery
Email receipts
Licence fulfilment
```

Use the transactional outbox pattern to avoid database/event inconsistency.

---

## Phase 7 — Redis

Add Redis only for measured needs.

Likely candidates:

```text
public feed cache
post-detail cache
rate limiting
idempotency keys
temporary authorization
```

MongoDB remains the source of truth.

---

## Phase 8 — Production Hardening

Future production work includes:

* structured logging;
* OpenTelemetry;
* metrics;
* tracing;
* CI/CD;
* Docker production deployment;
* load testing;
* backup/restore;
* health/readiness checks;
* secret management;
* queue monitoring.

---

# Architecture Direction

The target architecture is:

```text
DDD-oriented Modular Monolith
+
GraphQL for application reads
+
REST for files and commands
+
MongoDB
+
Apollo Client
+
Object Storage
+
RabbitMQ where asynchronous work is justified
+
Redis where measured caching is justified
+
Observability and load testing
```

The project intentionally avoids premature microservices and infrastructure complexity.

---

# Repository

GitHub:

```text
https://github.com/omar-ezzr/Gallery-Express
```

---

# Development Principle

SanpGallery follows one important rule:

> Add infrastructure only when the application has a concrete need for it.

The goal is not to use as many technologies as possible.

The goal is to keep the domain clear, the system measurable, and the architecture capable of evolving safely.
