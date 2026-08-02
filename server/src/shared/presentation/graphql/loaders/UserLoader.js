const DataLoader = require("dataloader");

function createUserLoader({ identity }) {
  return new DataLoader(async (ids) => {
    const uniqueIds = Array.from(new Set(ids.map((id) => id?.toString?.() || id)));
    const users = await identity.getUsersByIds(uniqueIds);
    const usersById = new Map(users.map((user) => {
      const id = user._id?.toString?.() || user.id?.toString?.() || user._id || user.id;
      return [id, user];
    }));

    return ids.map((id) => usersById.get(id?.toString?.() || id) || null);
  });
}

module.exports = createUserLoader;
