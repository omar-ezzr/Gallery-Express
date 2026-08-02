const { spawnSync } = require("child_process");
const path = require("path");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");
const { runMigrations } = require("../../scripts/migrate");

let mongoServer;

function makeLogger() {
  const logs = [];
  return {
    logs,
    log(message) {
      logs.push(String(message));
    },
  };
}

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create({ instance: { ip: "127.0.0.1" } });
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await mongoose.connection.db.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

test("migration runner executes migrations in numeric order and records history details", async () => {
  const calls = [];
  const logger = makeLogger();
  const migrations = ["002-second", "001-first"].map((name) => ({
    name,
    async up() {
      calls.push(name);
      return { marker: name };
    },
  }));

  const summary = await runMigrations({ mongoose, migrations, logger });
  expect(calls).toEqual(["001-first", "002-second"]);
  expect(summary.map((item) => item.status)).toEqual(["completed", "completed"]);

  const history = await mongoose.connection.collection("schema_migrations").find({}).sort({ name: 1 }).toArray();
  expect(history).toHaveLength(2);
  expect(history[0]).toMatchObject({ name: "001-first", status: "completed", details: { marker: "001-first" } });
  expect(history[0].durationMs).toEqual(expect.any(Number));
  expect(history[0].executedAt).toBeInstanceOf(Date);
});

test("migration runner skips completed migrations unless force is explicit", async () => {
  let calls = 0;
  const migrations = [{
    name: "001-once",
    async up() {
      calls += 1;
      return { calls };
    },
  }];

  await runMigrations({ mongoose, migrations, logger: makeLogger() });
  const skipped = await runMigrations({ mongoose, migrations, logger: makeLogger() });
  expect(calls).toBe(1);
  expect(skipped[0].status).toBe("skipped");

  await runMigrations({ mongoose, migrations, options: { force: true }, logger: makeLogger() });
  expect(calls).toBe(2);
});

test("migration runner dry-run performs no history writes", async () => {
  const migrations = [{ name: "001-dry", async up() { return { dry: true }; } }];
  const summary = await runMigrations({ mongoose, migrations, options: { dryRun: true }, logger: makeLogger() });
  expect(summary[0].status).toBe("dry-run");
  expect(await mongoose.connection.collection("schema_migrations").countDocuments()).toBe(0);
});

test("migration runner --name runs only the selected migration and unknown names fail", async () => {
  const calls = [];
  const migrations = [
    { name: "001-a", async up() { calls.push("a"); return {}; } },
    { name: "002-b", async up() { calls.push("b"); return {}; } },
  ];

  await runMigrations({ mongoose, migrations, options: { only: "002-b" }, logger: makeLogger() });
  expect(calls).toEqual(["b"]);
  await expect(runMigrations({ mongoose, migrations, options: { only: "missing" }, logger: makeLogger() }))
    .rejects.toThrow("Migration not found: missing");
});

test("migration runner records failure and stops later migrations", async () => {
  const calls = [];
  const migrations = [
    { name: "001-ok", async up() { calls.push("ok"); return {}; } },
    { name: "002-fails", async up() { calls.push("fails"); throw new Error("boom"); } },
    { name: "003-never", async up() { calls.push("never"); return {}; } },
  ];

  await expect(runMigrations({ mongoose, migrations, logger: makeLogger() })).rejects.toThrow("boom");
  expect(calls).toEqual(["ok", "fails"]);
  const failed = await mongoose.connection.collection("schema_migrations").findOne({ name: "002-fails" });
  expect(failed).toMatchObject({ status: "failed", details: { message: "boom" } });
});

test("migration runner logs summaries without credentials", async () => {
  const logger = makeLogger();
  await runMigrations({
    mongoose,
    migrations: [{ name: "001-safe", async up() { return { uri: "mongodb://user:secret@localhost/db" }; } }],
    logger,
  });

  expect(logger.logs.join("\n")).not.toContain("user:secret");
});

test("migration CLI fails immediately without MONGO_URL", () => {
  const result = spawnSync(
    process.execPath,
    [path.join(__dirname, "../../scripts/migrate.js"), "--dry-run"],
    {
      cwd: path.join(__dirname, "../.."),
      env: {
        PATH: process.env.PATH,
        NODE_ENV: "test",
        SECRET: "test_secret_value",
        MONGO_URL: "",
      },
      encoding: "utf8",
    }
  );

  expect(result.status).toBe(1);
  expect(result.stderr).toContain("MONGO_URL is required");
});
