const path = require("path");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

const defaultMigrations = [
  require("./migrations/001-migrate-post-name-to-city"),
  require("./migrations/002-migrate-post-userID-to-ownerId"),
  require("./migrations/003-migrate-reaction-counters"),
  require("./migrations/004-migrate-board-object-ids"),
  require("./migrations/005-migrate-purchases-to-orders"),
  require("./migrations/006-single-choice-reactions"),
  require("./migrations/007-heart-only-reactions"),
];

function parseArgs(argv) {
  return {
    dryRun: argv.includes("--dry-run"),
    force: argv.includes("--force"),
    only: argv.find((arg) => arg.startsWith("--name="))?.slice("--name=".length),
  };
}

function redactCredentials(value) {
  if (typeof value === "string") {
    return value.replace(/mongodb:\/\/([^:@/]+):([^@/]+)@/gi, "mongodb://***:***@");
  }

  if (Array.isArray(value)) {
    return value.map(redactCredentials);
  }

  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, redactCredentials(item)]));
  }

  return value;
}

async function runMigrations({
  mongoose: mongooseInstance,
  migrations = defaultMigrations,
  options = {},
  logger = console,
}) {
  const history = mongooseInstance.connection.collection("schema_migrations");
  const selected = options.only
    ? migrations.filter((migration) => migration.name === options.only)
    : [...migrations].sort((left, right) => left.name.localeCompare(right.name));

  if (options.only && selected.length === 0) {
    throw new Error(`Migration not found: ${options.only}`);
  }

  const summary = [];
  for (const migration of selected) {
    const existing = await history.findOne({ name: migration.name, status: "completed" });
    if (existing && !options.force && !options.dryRun) {
      const skipped = { name: migration.name, status: "skipped", details: "already completed" };
      summary.push(skipped);
      continue;
    }

    const startedAt = Date.now();
    try {
      const details = await migration.up({ mongoose: mongooseInstance, dryRun: Boolean(options.dryRun) });
      const durationMs = Date.now() - startedAt;
      const status = options.dryRun ? "dry-run" : "completed";
      const item = { name: migration.name, status, durationMs, details };
      summary.push(item);

      if (!options.dryRun) {
        await history.updateOne(
          { name: migration.name },
          {
            $set: {
              name: migration.name,
              executedAt: new Date(),
              durationMs,
              status,
              details,
            },
          },
          { upsert: true }
        );
      }
    } catch (error) {
      const durationMs = Date.now() - startedAt;
      if (!options.dryRun) {
        await history.updateOne(
          { name: migration.name },
          {
            $set: {
              name: migration.name,
              executedAt: new Date(),
              durationMs,
              status: "failed",
              details: { message: error.message },
            },
          },
          { upsert: true }
        );
      }
      throw error;
    }
  }

  logger.log(JSON.stringify(redactCredentials(summary), null, 2));
  return summary;
}

async function runCli(argv = process.argv.slice(2), logger = console) {
  dotenv.config({ path: path.join(__dirname, "..", "data.env") });
  const options = parseArgs(argv);

  if (!process.env.MONGO_URL) {
    throw new Error("MONGO_URL is required for migrations");
  }

  await mongoose.connect(process.env.MONGO_URL);
  logger.log(`Database: ${mongoose.connection.db.databaseName}`);
  return runMigrations({ mongoose, migrations: defaultMigrations, options, logger });
}

if (require.main === module) {
  runCli()
    .catch((error) => {
      console.error(error.message);
      process.exitCode = 1;
    })
    .finally(async () => {
      await mongoose.disconnect();
    });
}

module.exports = {
  parseArgs,
  runCli,
  runMigrations,
  defaultMigrations,
};
