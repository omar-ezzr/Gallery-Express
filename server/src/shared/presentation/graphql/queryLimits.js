const { GraphQLError, Kind } = require("graphql");

function depthLimit(maxDepth) {
  return function depthLimitRule(context) {
    const fragments = Object.create(null);

    function measureSelectionSet(selectionSet, depth, visitedFragments = new Set()) {
      if (!selectionSet) {
        return depth;
      }

      return selectionSet.selections.reduce((max, selection) => {
        if (selection.kind === Kind.FIELD) {
          return Math.max(max, measureSelectionSet(selection.selectionSet, depth + 1, visitedFragments));
        }

        if (selection.kind === Kind.INLINE_FRAGMENT) {
          return Math.max(max, measureSelectionSet(selection.selectionSet, depth, visitedFragments));
        }

        if (selection.kind === Kind.FRAGMENT_SPREAD) {
          const fragmentName = selection.name.value;
          if (visitedFragments.has(fragmentName) || !fragments[fragmentName]) {
            return max;
          }
          const nextVisited = new Set(visitedFragments);
          nextVisited.add(fragmentName);
          return Math.max(max, measureSelectionSet(fragments[fragmentName].selectionSet, depth, nextVisited));
        }

        return max;
      }, depth);
    }

    return {
      FragmentDefinition(node) {
        fragments[node.name.value] = node;
      },
      OperationDefinition(node) {
        const depth = measureSelectionSet(node.selectionSet, 0);
        if (depth > maxDepth) {
          context.reportError(new GraphQLError(`GraphQL query depth ${depth} exceeds maximum depth ${maxDepth}`, {
            extensions: { code: "BAD_USER_INPUT" },
          }));
        }
      },
    };
  };
}

function complexityLimit(maxComplexity) {
  return function complexityLimitRule(context) {
    let complexity = 0;
    return {
      Field() {
        complexity += 1;
        if (complexity > maxComplexity) {
          context.reportError(new GraphQLError(`GraphQL query complexity exceeds maximum complexity ${maxComplexity}`, {
            extensions: { code: "BAD_USER_INPUT" },
          }));
        }
      },
    };
  };
}

function introspectionLimit(enabled) {
  return function introspectionLimitRule(context) {
    return {
      Field(node) {
        if (!enabled && node.name.value.startsWith("__")) {
          context.reportError(new GraphQLError("GraphQL introspection is disabled", {
            extensions: { code: "FORBIDDEN" },
          }));
        }
      },
    };
  };
}

module.exports = {
  depthLimit,
  complexityLimit,
  introspectionLimit,
};
