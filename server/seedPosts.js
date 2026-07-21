require("dotenv").config({ path: "./data.env" });

const mongoose = require("mongoose");
const PostModule = require("./models/Post");

const seedPosts = [
  {
    name: "Rabat",
    description: "A calm Moroccan street scene with warm colors and travel energy.",
    articleImage: "pexels-nazih-ilyass-5743008.jpg",
    LIKE: 12,
    Heart: 7,
  },
  {
    name: "Casa",
    description: "Urban Morocco mood with architecture, movement, and everyday life.",
    articleImage: "pexels-zakaria-faizi-4359017.jpg",
    LIKE: 18,
    Heart: 11,
  },
  {
    name: "Tanger",
    description: "Northern Morocco atmosphere with blue tones and coastal travel feeling.",
    articleImage: "tanger.jpg",
    LIKE: 25,
    Heart: 16,
  },
  {
    name: "Rabat",
    description: "A beautiful Moroccan view made for discovery and saving inspiration.",
    articleImage: "pexels-idriss-meliani-10203425.jpg",
    LIKE: 9,
    Heart: 5,
  },
  {
    name: "Casa",
    description: "A strong city photo with authentic Moroccan street photography style.",
    articleImage: "pexels-moussa-idrissi-9208230.jpg",
    LIKE: 31,
    Heart: 22,
  },
  {
    name: "Marakkech",
    description: "Marrakech travel colors, old city feeling, and warm visual identity.",
    articleImage: "marrakech2.jpg",
    LIKE: 42,
    Heart: 28,
  },
];

const runSeed = async () => {
  try {
    const mongoUrl = process.env.MONGO_URL || process.env.MONGO_URI;

    if (!mongoUrl) {
      console.error("Missing MongoDB connection string. Check server/data.env.");
      process.exit(1);
    }

    await mongoose.connect(mongoUrl);

    const existingCount = await PostModule.countDocuments();

    if (existingCount > 0) {
      console.log(`Seed skipped. Database already has ${existingCount} posts.`);
      await mongoose.disconnect();
      process.exit(0);
    }

    const demoUserId = new mongoose.Types.ObjectId().toString();

    const postsWithOwner = seedPosts.map((post) => ({
      ...post,
      userID: demoUserId,
    }));

    await PostModule.insertMany(postsWithOwner);

    console.log(`Seed completed. Inserted ${postsWithOwner.length} demo posts.`);
    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error);
    await mongoose.disconnect();
    process.exit(1);
  }
};

runSeed();