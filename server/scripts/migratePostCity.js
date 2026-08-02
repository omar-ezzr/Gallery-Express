require("dotenv").config();
const mongoose = require("mongoose");
const Post = require("../src/modules/catalog/infrastructure/mongoose/PostModel");

async function run() {
  const mongoUrl = process.env.MONGO_URL || process.env.DB_URI || "mongodb://127.0.0.1:27017/GalleryTravel";
  await mongoose.connect(mongoUrl);

  const result = await Post.updateMany(
    {
      $or: [{ city: { $exists: false } }, { city: "" }, { city: null }],
      name: { $exists: true, $nin: ["", null] },
    },
    [{ $set: { city: "$name" } }]
  );

  console.log(`Matched ${result.matchedCount}; updated ${result.modifiedCount}.`);
  await mongoose.disconnect();
}

run().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
