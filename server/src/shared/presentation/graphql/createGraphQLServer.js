const { createHandler } = require("graphql-http/lib/use/express");
const { execute } = require("graphql");
const { env } = require("../../../config/env");
const { createSchema, fieldResolver } = require("./schema");
const { createGraphQLContext } = require("./context");
const { toGraphQLError } = require("./errors");
const { depthLimit, complexityLimit, introspectionLimit } = require("./queryLimits");

function formatError(error) {
  const mapped = toGraphQLError(error.originalError || error, {
    requestId: error.extensions?.requestId,
    logger: console,
  });
  const requestId = mapped.extensions?.requestId;
  return {
    message: mapped.message,
    extensions: {
      code: mapped.extensions?.code || "INTERNAL_SERVER_ERROR",
      ...(requestId ? { requestId } : {}),
    },
  };
}

function createGraphQLServer({ modules }) {
  const schema = createSchema();
  const contextFactory = createGraphQLContext({ modules });

  const handler = createHandler({
    schema,
    context(req) {
      return contextFactory(req.raw);
    },
    execute(args) {
      return execute({
        ...args,
        fieldResolver,
      });
    },
    validationRules: [
      introspectionLimit(env.graphqlIntrospection),
      depthLimit(env.graphqlMaxDepth),
      complexityLimit(env.graphqlMaxComplexity),
    ],
    formatError,
  });

  return async function graphQLMiddleware(req, res, next) {
    if (req.method === "GET" && !env.graphqlIde) {
      return res.status(405).json({ errors: [{ message: "GraphQL GET is disabled" }] });
    }

    try {
      return await handler(req, res);
    } catch (error) {
      const context = {
        requestId: req.headers["x-request-id"],
        logger: console,
      };
      const mapped = toGraphQLError(error, context);
      return res.status(200).json({ errors: [formatError(mapped)] });
    }
  };
}

module.exports = createGraphQLServer;
