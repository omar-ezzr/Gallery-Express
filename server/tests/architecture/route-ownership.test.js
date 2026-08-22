const fs = require("fs");
const path = require("path");

const projectRoot = path.join(__dirname, "../..");
const serverSrc = path.join(projectRoot, "src");

function walkFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      return walkFiles(fullPath);
    }

    return entry.isFile() && entry.name.endsWith(".js") ? [fullPath] : [];
  });
}

function readSource(relativePath) {
  return fs.readFileSync(path.join(projectRoot, relativePath), "utf8");
}

function collectRouteRegistrations() {
  const registrations = [];
  const routePattern = /router\.(get|post|put|delete|patch)\(\s*["']([^"']+)["']/g;

  for (const file of walkFiles(serverSrc)) {
    const source = fs.readFileSync(file, "utf8");
    let match = routePattern.exec(source);

    while (match) {
      registrations.push({
        method: match[1].toUpperCase(),
        path: match[2],
        file: path.relative(projectRoot, file),
      });
      match = routePattern.exec(source);
    }
  }

  return registrations;
}

test("canonical heart route is owned by the reactions router and mounted once", () => {
  const app = readSource("src/app.js");
  const routes = readSource("src/modules/social/presentation/http/reaction.routes.js");

  expect(app).toContain('app.use("/reactions", reactionRoutes)');
  expect(app).not.toContain("legacyReactionRoutes");
  expect(routes).toContain('router.put(\n  "/:postId/heart"');
  expect(routes).not.toContain('"/reactions/:postId/heart"');
});

test("retired reaction compatibility routes are not registered", () => {
  const registrations = collectRouteRegistrations();
  const retiredRoutes = new Set([
    "GET /Posts",
    "GET /Rabat",
    "GET /Casa",
    "GET /Marakkech",
    "PUT /updateLIKE/:id",
    "PUT /updateLIKEDecr/:id",
    "PUT /updateHeart/:id",
    "PUT /updateHeartDecr/:id",
    "DELETE /:postId/heart",
  ]);

  const registered = registrations.map((route) => `${route.method} ${route.path}`);
  expect(registered.filter((route) => retiredRoutes.has(route))).toEqual([]);
});

test("active route files do not register duplicate method/path pairs", () => {
  const duplicates = [];
  const seen = new Map();

  for (const route of collectRouteRegistrations()) {
    const key = `${route.method} ${route.path}`;
    const existing = seen.get(key);

    if (existing) {
      duplicates.push(`${key}: ${existing} and ${route.file}`);
    } else {
      seen.set(key, route.file);
    }
  }

  expect(duplicates).toEqual([]);
});

test("retired compatibility modules are not present in runtime source", () => {
  const retiredFiles = [
    "src/modules/auth/auth.controller.js",
    "src/modules/auth/auth.routes.js",
    "src/modules/auth/auth.service.js",
    "src/modules/auth/user.repository.js",
    "src/modules/purchases/purchase.service.js",
    "src/modules/purchases/purchase.repository.js",
    "src/modules/social/reaction.service.js",
    "src/modules/social/reaction.repository.js",
    "src/modules/boards/board.routes.js",
    "src/modules/boards/board.service.js",
  ];

  expect(retiredFiles.filter((file) => fs.existsSync(path.join(projectRoot, file)))).toEqual([]);
});
