// @vitest-environment node
import { execFileSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Script } from "node:vm";
import { describe, expect, it } from "vitest";

const root = fileURLToPath(new URL("..", import.meta.url));
const pkg = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));

// Plain Node, not Vitest: Vite adds a default export to CommonJS files by itself,
// so an import that fails for users could still pass inside a test file.
// The package can import itself by name because it has an "exports" map.
const node = (type, code) =>
  execFileSync(process.execPath, [`--input-type=${type}`, "-e", code], {
    cwd: root,
    encoding: "utf8",
  }).trim();

const ADAPTERS = [
  "CustomAdapter",
  "GoogleAnalyticsAdapter",
  "GoogleTagManagerAdapter",
  "MixpanelAdapter",
  "PlausibleAdapter",
  "PostHogAdapter",
  "SegmentAdapter",
  "SocialShareAnalyticsPlugin",
];

describe("package entry points", () => {
  it("imports the class as a default and a named export", () => {
    const out = node(
      "module",
      `import SocialShareButton, { SocialShareButton as named } from "${pkg.name}";
       console.log(typeof SocialShareButton, SocialShareButton.name, SocialShareButton === named);`
    );
    expect(out).toBe("function SocialShareButton true");
  });

  it("requires the class", () => {
    const out = node(
      "commonjs",
      `const SocialShareButton = require("${pkg.name}");
       console.log(typeof SocialShareButton, SocialShareButton.name);`
    );
    expect(out).toBe("function SocialShareButton");
  });

  it("gives import and require the same class", () => {
    const out = node(
      "module",
      `import { createRequire } from "node:module";
       import SocialShareButton from "${pkg.name}";
       const require = createRequire(import.meta.url);
       console.log(require("${pkg.name}") === SocialShareButton);`
    );
    expect(out).toBe("true");
  });

  it("keeps the documented src/ paths working", () => {
    const out = node(
      "module",
      `import SocialShareButton from "${pkg.name}/src/social-share-button.js";
       console.log(SocialShareButton.name, import.meta.resolve("${pkg.name}/src/social-share-button.css"));`
    );
    expect(out).toMatch(/^SocialShareButton file:.*\/src\/social-share-button\.css$/);
  });

  it("exports every analytics adapter to import and require", () => {
    const esm = node(
      "module",
      `import * as all from "${pkg.name}/analytics";
       console.log(Object.keys(all).filter((key) => key !== "default").sort().join());`
    );
    const cjs = node(
      "commonjs",
      `console.log(Object.keys(require("${pkg.name}/analytics")).sort().join());`
    );
    expect(esm).toBe(ADAPTERS.join());
    expect(cjs).toBe(ADAPTERS.join());
  });

  it("ships every file that package.json points to", () => {
    const paths = (entry) =>
      typeof entry === "string" ? [entry] : Object.values(entry).flatMap(paths);
    const targets = paths(pkg.exports)
      .concat(pkg.main, pkg.module)
      .filter((target) => !target.includes("*") && target !== "./package.json");

    for (const target of targets) {
      expect(existsSync(`${root}/${target}`), `${target} exists`).toBe(true);
      expect(pkg.files, `${target} is in "files"`).toContain(target.replace("./", ""));
    }
  });
});

// What the types accept is tested in tests/types, with the TypeScript compiler
describe("type declarations", () => {
  // Git can check files out with Windows line endings
  const read = (file) => readFileSync(`${root}/src/${file}`, "utf8").replace(/\r\n/g, "\n");
  const members = (name) => {
    const [, body] = read("social-share-types.d.ts").match(
      new RegExp(`interface ${name} \\{\\n(.*?)\\n\\}`, "s")
    );
    return [...body.matchAll(/^ {2}(\w+)\?:/gm)].map(([, key]) => key).sort();
  };

  it("ships every declaration file", () => {
    const declarations = readdirSync(`${root}/src`).filter((file) => /\.d\.m?ts$/.test(file));
    expect(pkg.files).toEqual(expect.arrayContaining(declarations.map((file) => `src/${file}`)));
  });

  it("declares every option and label of the library", () => {
    const { options } = JSON.parse(
      node(
        "commonjs",
        `const SocialShareButton = require("${pkg.name}");
         console.log(JSON.stringify({ options: new SocialShareButton().options }));`
      )
    );
    expect(members("SocialShareButtonOptions")).toEqual(Object.keys(options).sort());
    expect(members("SocialShareLabels")).toEqual(Object.keys(options.labels).sort());
  });

  it("declares every analytics adapter", () => {
    const classes = [...read("social-share-analytics.d.ts").matchAll(/^export class (\w+)/gm)];
    expect(classes.map(([, name]) => name).sort()).toEqual(ADAPTERS);
  });
});

describe("script tag support", () => {
  // `new Script` parses like a classic <script>: an `export` or `import` statement throws
  it.each([
    "src/social-share-button.js",
    "src/social-share-analytics.js",
    "src/social-share-button-qr.js",
  ])("parses %s as a classic script", (file) => {
    expect(() => new Script(readFileSync(`${root}/${file}`, "utf8"))).not.toThrow();
  });
});
