const { GraphQLError } = require("graphql");
const AppError = require("../../errors/AppError");

const statusToGraphQLCode = new Map([
  [400, "BAD_USER_INPUT"],
  [401, "UNAUTHENTICATED"],
  [403, "FORBIDDEN"],
  [404, "NOT_FOUND"],
  [409, "CONFLICT"],
]);

function toGraphQLError(error, context = {}) {
  if (error instanceof GraphQLError && error.extensions?.code) {
    return error;
  }

  if (error instanceof GraphQLError && !error.originalError) {
    return new GraphQLError(error.message, {
      extensions: {
        code: "BAD_USER_INPUT",
        requestId: context.requestId,
      },
    });
  }

  if (error instanceof AppError || error.isOperational) {
    return new GraphQLError(error.message, {
      extensions: {
        code: error.code || statusToGraphQLCode.get(error.statusCode) || "INTERNAL_SERVER_ERROR",
        requestId: context.requestId,
      },
    });
  }

  context.logger?.error?.("Unexpected GraphQL error", {
    requestId: context.requestId,
    error,
  });

  return new GraphQLError("Internal server error", {
    extensions: {
      code: "INTERNAL_SERVER_ERROR",
      requestId: context.requestId,
    },
  });
}

function requireAuthenticatedUser(context) {
  if (context.authError) {
    throw context.authError;
  }

  if (!context.currentUser?.id) {
    throw new AppError("Authentication required", 401, "UNAUTHENTICATED");
  }

  return context.currentUser;
}

module.exports = {
  toGraphQLError,
  requireAuthenticatedUser,
};
