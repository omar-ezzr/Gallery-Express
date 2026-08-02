const name = "001-migrate-post-name-to-city";

async function up({ mongoose, dryRun = false }) {
  const posts = mongoose.connection.collection("posts");
  const filter = {
    $and: [
      { $or: [{ city: { $exists: false } }, { city: "" }, { city: null }] },
      { name: { $exists: true, $type: "string", $ne: "" } },
    ],
  };
  const matched = await posts.countDocuments(filter);
  const skipped = await posts.countDocuments({ $or: [{ city: { $exists: true, $ne: "" } }, { name: { $exists: false } }, { name: "" }] });

  if (dryRun || matched === 0) {
    return { matchedCount: matched, modifiedCount: 0, skippedCount: skipped };
  }

  const result = await posts.updateMany(filter, [{ $set: { city: "$name" } }]);
  return { matchedCount: matched, modifiedCount: result.modifiedCount, skippedCount: skipped };
}

module.exports = { name, up };
