const createUserLoader = require("./UserLoader");
const createReactionSummaryLoader = require("./ReactionSummaryLoader");
const createListingLoader = require("./ListingLoader");
const createBoardLoader = require("./BoardLoader");
const createPostLoader = require("./PostLoader");
const createLicenceGrantLoader = require("./LicenceGrantLoader");

function createLoaders({ modules, currentUser }) {
  return {
    userById: createUserLoader({ identity: modules.identity }),
    reactionSummaryByPostId: createReactionSummaryLoader({
      social: modules.social,
      currentUserId: currentUser?.id || "",
    }),
    listingByPost: createListingLoader(),
    boardById: createBoardLoader({
      boards: modules.boards,
      currentUserId: currentUser?.id || "",
    }),
    postById: createPostLoader({ catalog: modules.catalog }),
    licenceGrantByOrderId: createLicenceGrantLoader({ marketplace: modules.marketplace }),
  };
}

module.exports = createLoaders;
