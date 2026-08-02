module.exports = `
  enum BoardVisibility {
    public
    private
  }

  extend type Query {
    myBoards: [Board!]!
    board(id: ID!): Board
  }

  type Board {
    id: ID!
    title: String!
    description: String
    visibility: BoardVisibility!
    owner: User!
    coverPost: Post
    savedPosts: [SavedPost!]!
    createdAt: DateTime!
    updatedAt: DateTime!
  }

  type SavedPost {
    id: ID!
    post: Post!
    createdAt: DateTime!
  }
`;
