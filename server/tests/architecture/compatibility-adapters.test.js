const fs = require("fs");
const path = require("path");

const projectRoot = path.join(__dirname, "../..");

const adapters = [
  {
    file: "src/modules/auth/auth.service.js",
    publicModuleImport: "../identity",
  },
  {
    file: "src/modules/auth/user.repository.js",
    publicModuleImport: "../identity",
  },
  {
    file: "src/modules/boards/board.service.js",
    publicModuleImport: "./index",
  },
  {
    file: "src/modules/social/reaction.service.js",
    publicModuleImport: "./index",
  },
];

function readAdapter(relativePath) {
  return fs.readFileSync(path.join(projectRoot, relativePath), "utf8");
}

test("deprecated compatibility adapters contain no infrastructure or password/counter logic", () => {
  const forbiddenPattern = /repository|model|mongoose|bcrypt|jsonwebtoken|infrastructure|hash\(|compare\(|findOne|findById|create\(|deleteOne|\$inc|reactionCount/i;

  const violations = adapters.flatMap(({ file }) => {
    const source = readAdapter(file)
      .replace(/\/\*\*[\s\S]*?\*\//g, "")
      .replace(/\/\/.*$/gm, "");
    return forbiddenPattern.test(source) ? [file] : [];
  });

  expect(violations).toEqual([]);
});

test("deprecated compatibility adapters delegate through public module APIs", () => {
  const violations = adapters.flatMap(({ file, publicModuleImport }) => {
    const source = readAdapter(file);
    const hasDeprecationNotice = source.includes("@deprecated Compatibility adapter.");
    const importsPublicModule = source.includes(`require("${publicModuleImport}")`);
    return hasDeprecationNotice && importsPublicModule ? [] : [file];
  });

  expect(violations).toEqual([]);
});

test("Identity auth routes enter RegisterUser and AuthenticateUser use cases", () => {
  const identityIndex = readAdapter("src/modules/identity/index.js");
  expect(identityIndex).toContain('require("./application/commands/RegisterUser")');
  expect(identityIndex).toContain('require("./application/commands/AuthenticateUser")');

  const authAdapter = readAdapter("src/modules/auth/auth.service.js");
  expect(authAdapter).toContain("identity.registerUser");
  expect(authAdapter).toContain("identity.authenticateUser");
  expect(authAdapter).not.toMatch(/bcrypt|jsonwebtoken|passwordHash|compare\(|hash\(/);
});

test("Boards and Social runtime use layered module APIs instead of legacy services", () => {
  const app = readAdapter("src/app.js");
  expect(app).toContain('require("./modules/boards/presentation/http/board.routes")');
  expect(app).toContain('require("./modules/social/presentation/http/reaction.routes")');

  const boardController = readAdapter("src/modules/boards/presentation/http/board.controller.js");
  expect(boardController).toContain('require("../../index")');
  expect(boardController).not.toContain("board.service");

  const reactionController = readAdapter("src/modules/social/presentation/http/reaction.controller.js");
  expect(reactionController).toContain('require("../../index")');
  expect(reactionController).not.toContain("reaction.service");
});
