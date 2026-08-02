module.exports = `
  type Query {
    feed(input: FeedInput!): PostConnection!
    post(id: ID!): Post
  }

  input FeedInput {
    first: Int = 20
    after: String
    city: String
    search: String
    ownerId: ID
    tags: [String!]
  }

  type PostConnection {
    edges: [PostEdge!]!
    pageInfo: PageInfo!
    totalCount: Int!
  }

  type PostEdge {
    cursor: String!
    node: Post!
  }

  type PageInfo {
    hasNextPage: Boolean!
    endCursor: String
  }

  type Post {
    id: ID!
    city: String!
    description: String
    previewUrl: String!
    owner: User!
    reactionSummary: ReactionSummary!
    listing: Listing
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Listing {
    isForSale: Boolean!
    amountMinor: Int
    currency: String
    licenceType: String
  }
`;
