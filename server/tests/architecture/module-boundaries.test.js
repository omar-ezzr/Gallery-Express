const fs = require("fs");
const path = require("path");

const modulesRoot = path.join(__dirname, "../../src/modules");

function walkFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const fullPath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      return walkFiles(fullPath);
    }

    if (!entry.isFile() || !entry.name.endsWith(".js")) {
      return [];
    }

    if (/\.test\.js$|\.spec\.js$|generated/i.test(entry.name)) {
      return [];
    }

    return [fullPath];
  });
}

function moduleName(filePath) {
  return path.relative(modulesRoot, filePath).split(path.sep)[0];
}

function moduleRelativePath(filePath) {
  return path.relative(path.join(modulesRoot, moduleName(filePath)), filePath).replaceAll(path.sep, "/");
}

function requireTargets(source) {
  const targets = [];
  const pattern = /require\(["']([^"']+)["']\)/g;
  let match = pattern.exec(source);
  while (match) {
    targets.push(match[1]);
    match = pattern.exec(source);
  }
  return targets;
}

function resolveRelativeImport(fromFile, target) {
  if (!target.startsWith(".")) {
    return null;
  }

  const base = path.normalize(path.join(path.dirname(fromFile), target));
  const candidates = [
    `${base}.js`,
    path.join(base, "index.js"),
    base,
  ];

  const resolved = candidates.find((candidate) => fs.existsSync(candidate) && fs.statSync(candidate).isFile());
  if (!resolved || !resolved.startsWith(modulesRoot)) {
    return null;
  }

  return resolved;
}

function layerFor(filePath) {
  const relative = moduleRelativePath(filePath);
  const [firstSegment] = relative.split("/");
  return ["domain", "application", "infrastructure", "presentation"].includes(firstSegment)
    ? firstSegment
    : "compatibility";
}

function isCompositionRoot(filePath) {
  const relative = moduleRelativePath(filePath);
  return relative === "index.js" || relative === "application/dependencies.js";
}

function formatViolation(file, target, reason) {
  return `${path.relative(process.cwd(), file)} -> ${target} (${reason})`;
}

function collectViolations(files = walkFiles(modulesRoot)) {
  const violations = [];

  for (const file of files) {
    const currentModule = moduleName(file);
    const currentLayer = layerFor(file);
    const source = fs.readFileSync(file, "utf8");

    for (const target of requireTargets(source)) {
      const resolved = resolveRelativeImport(file, target);
      const targetText = target.toLowerCase();

      if (currentLayer === "domain" && (
        /application|infrastructure|presentation|routes?|controllers?/.test(targetText)
        || ["express", "mongoose"].includes(target)
      )) {
        violations.push(formatViolation(file, target, "domain depends on forbidden layer or HTTP/database package"));
      }

      if (currentLayer === "infrastructure" && /presentation|routes?|controllers?/.test(targetText)) {
        violations.push(formatViolation(file, target, "infrastructure depends on presentation"));
      }

      if (currentLayer === "presentation" && /mongoose|model|repository|infrastructure/.test(targetText)) {
        violations.push(formatViolation(file, target, "presentation depends on persistence infrastructure"));
      }

      if (moduleRelativePath(file).includes("presentation/graphql/") && /mongoose|model|repository|infrastructure/.test(targetText)) {
        violations.push(formatViolation(file, target, "GraphQL resolver depends on persistence infrastructure"));
      }

      if (!resolved) {
        if (currentLayer === "application" && !isCompositionRoot(file) && ["express", "mongoose"].includes(target)) {
          violations.push(formatViolation(file, target, "application depends on HTTP/database package"));
        }
        continue;
      }

      const targetModule = moduleName(resolved);
      const relativeTarget = path.relative(modulesRoot, resolved).replaceAll(path.sep, "/");
      const targetLayer = layerFor(resolved);

      if (targetModule !== currentModule) {
        const importsPublicApi = relativeTarget === `${targetModule}/index.js`;
        const importsAllowedShared = target.includes("/shared/") || target.includes("../../shared/");
        if (!importsPublicApi && !importsAllowedShared) {
          violations.push(formatViolation(file, target, "cross-module import bypasses public module API"));
        }
        continue;
      }

      if (currentLayer === "domain" && ["application", "infrastructure", "presentation"].includes(targetLayer)) {
        violations.push(formatViolation(file, target, "domain depends on an outer same-module layer"));
      }

      if (currentLayer === "application" && !isCompositionRoot(file)) {
        if (["infrastructure", "presentation"].includes(targetLayer)) {
          violations.push(formatViolation(file, target, "application depends on same-module infrastructure or presentation"));
        }

        if (/models?|mongoose|controllers?|routes?/.test(targetText)) {
          violations.push(formatViolation(file, target, "application imports forbidden same-module implementation detail"));
        }
      }

      if (currentLayer === "infrastructure" && targetLayer === "presentation") {
        violations.push(formatViolation(file, target, "infrastructure depends on presentation"));
      }

      if (currentLayer === "presentation" && targetLayer === "infrastructure") {
        violations.push(formatViolation(file, target, "presentation depends on same-module infrastructure"));
      }
    }
  }

  return violations;
}

test("module imports obey cross-module and same-module layer boundaries", () => {
  const violations = collectViolations();
  expect(violations).toEqual([]);
});

test("architecture checker reports exact violating file and forbidden import", () => {
  const fixtureRoot = path.join(modulesRoot, "__fixture_architecture__");
  const fixtureFile = path.join(fixtureRoot, "application/commands/Bad.js");
  fs.mkdirSync(path.dirname(fixtureFile), { recursive: true });
  fs.mkdirSync(path.join(fixtureRoot, "infrastructure/mongoose/repositories"), { recursive: true });
  fs.writeFileSync(path.join(fixtureRoot, "infrastructure/mongoose/repositories/Repo.js"), "module.exports = {};\n");
  fs.writeFileSync(fixtureFile, 'const Repo = require("../../infrastructure/mongoose/repositories/Repo");\nmodule.exports = Repo;\n');

  try {
    const violations = collectViolations([fixtureFile]);
    expect(violations).toEqual(expect.arrayContaining([
      expect.stringContaining("__fixture_architecture__/application/commands/Bad.js -> ../../infrastructure/mongoose/repositories/Repo"),
    ]));
    expect(violations.length).toBeGreaterThan(0);
  } finally {
    fs.rmSync(fixtureRoot, { recursive: true, force: true });
  }
});

test("GraphQL presentation files do not import persistence implementation details", () => {
  const files = walkFiles(modulesRoot).filter((file) => moduleRelativePath(file).includes("presentation/graphql/"));
  const violations = collectViolations(files).filter((violation) => violation.includes("GraphQL resolver"));
  expect(violations).toEqual([]);
});
