const { GraphQLScalarType, Kind } = require("graphql");

const DateTime = new GraphQLScalarType({
  name: "DateTime",
  serialize(value) {
    return value ? new Date(value).toISOString() : null;
  },
  parseValue(value) {
    return value ? new Date(value) : null;
  },
  parseLiteral(ast) {
    return ast.kind === Kind.STRING ? new Date(ast.value) : null;
  },
});

module.exports = DateTime;
