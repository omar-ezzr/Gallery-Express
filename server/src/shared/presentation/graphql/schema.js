const { buildSchema, defaultFieldResolver } = require("graphql");
const DateTime = require("./scalars/DateTime");

const identityTypeDefs = require("../../../modules/identity/presentation/graphql/identity.typeDefs");
const identityResolvers = require("../../../modules/identity/presentation/graphql/identity.resolvers");
const catalogTypeDefs = require("../../../modules/catalog/presentation/graphql/catalog.typeDefs");
const catalogResolvers = require("../../../modules/catalog/presentation/graphql/catalog.resolvers");
const socialTypeDefs = require("../../../modules/social/presentation/graphql/social.typeDefs");
const socialResolvers = require("../../../modules/social/presentation/graphql/social.resolvers");
const boardTypeDefs = require("../../../modules/boards/presentation/graphql/board.typeDefs");
const boardResolvers = require("../../../modules/boards/presentation/graphql/board.resolvers");
const marketplaceTypeDefs = require("../../../modules/marketplace/presentation/graphql/marketplace.typeDefs");
const marketplaceResolvers = require("../../../modules/marketplace/presentation/graphql/marketplace.resolvers");

const baseTypeDefs = `
  scalar DateTime
`;

function mergeResolvers(resolverMaps) {
  return resolverMaps.reduce((merged, resolverMap) => {
    Object.entries(resolverMap).forEach(([typeName, fields]) => {
      merged[typeName] = {
        ...(merged[typeName] || {}),
        ...fields,
      };
    });
    return merged;
  }, {});
}

function createSchema() {
  const schema = buildSchema([
    baseTypeDefs,
    catalogTypeDefs,
    identityTypeDefs,
    socialTypeDefs,
    boardTypeDefs,
    marketplaceTypeDefs,
  ].join("\n"));

  const dateTimeType = schema.getType("DateTime");
  dateTimeType.serialize = DateTime.serialize;
  dateTimeType.parseValue = DateTime.parseValue;
  dateTimeType.parseLiteral = DateTime.parseLiteral;

  return schema;
}

const resolvers = mergeResolvers([
  identityResolvers,
  catalogResolvers,
  socialResolvers,
  boardResolvers,
  marketplaceResolvers,
]);

function fieldResolver(source, args, context, info) {
  const resolver = resolvers[info.parentType.name]?.[info.fieldName];
  if (resolver) {
    return resolver(source, args, context, info);
  }

  return defaultFieldResolver(source, args, context, info);
}

module.exports = {
  createSchema,
  resolvers,
  fieldResolver,
};
