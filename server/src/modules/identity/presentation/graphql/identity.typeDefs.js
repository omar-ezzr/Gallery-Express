module.exports = `
  enum UserRole {
    user
    creator
    admin
  }

  enum AccountStatus {
    active
    suspended
    disabled
  }

  type User {
    id: ID!
    username: String!
    role: UserRole!
    accountStatus: AccountStatus!
    createdAt: DateTime!
  }
`;
