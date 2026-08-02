module.exports = `
  enum OrderStatus {
    pending
    payment_processing
    paid
    licence_granted
    cancelled
    refunded
  }

  enum LicenceGrantStatus {
    active
    revoked
    refunded
  }

  extend type Query {
    myPurchases: [Order!]!
    mySales: [Order!]!
  }

  type Order {
    id: ID!
    post: Post!
    buyer: User!
    seller: User!
    money: Money!
    licenceType: String!
    status: OrderStatus!
    licenceGrant: LicenceGrant
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type Money {
    amountMinor: Int!
    currency: String!
  }

  type LicenceGrant {
    id: ID!
    status: LicenceGrantStatus!
    licenceType: String!
    downloadCount: Int!
    grantedAt: DateTime
    lastDownloadedAt: DateTime
  }
`;
