const mongoose = require("mongoose");
const { env } = require("./env");

async function connectDatabase() {
  await mongoose.connect(env.mongoUrl);
}

async function disconnectDatabase() {
  await mongoose.connection.close();
}

module.exports = {
  connectDatabase,
  disconnectDatabase,
};
