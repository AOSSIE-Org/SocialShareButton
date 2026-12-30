import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { qwikVite } from "@builder.io/qwik/optimizer";

const QWIK_TESTS = "tests/social-share-button-qwik.test.js";

/** The wrappers contain JSX without naming a runtime, and one Vite config has only one default. */
const preactJsx = {
  name: "preact-jsx",
  enforce: "pre",
  transform: (code, id) =>
    id.includes("social-share-button-preact.jsx")
      ? { code: `/** @jsxImportSource preact */ ${code}`, map: null }
      : null,
};

const file = (path) => fileURLToPath(new URL(path, import.meta.url));

/** What the registry component imports, once it is installed in someone's project. */
const registryAliases = [
  { find: "@/registry/default/ui/button", replacement: file("./tests/stubs/button.jsx") },
  { find: /^@aossie-org\/social-share-button$/, replacement: file("./src/social-share-button.js") },
  { find: /^@aossie-org\/social-share-button\/src\//, replacement: file("./src/") },
];

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [preactJsx],
        esbuild: { jsx: "automatic" },
        resolve: { alias: registryAliases },
        test: {
          name: "library",
          environment: "jsdom",
          include: ["tests/**/*.test.js"],
          exclude: [QWIK_TESTS],
        },
      },
      {
        // Separate, because Qwik's compiler also changes how the other wrappers are compiled
        plugins: [qwikVite({ csr: true, srcDir: "src" })],
        test: { name: "qwik", environment: "jsdom", include: [QWIK_TESTS] },
      },
    ],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "lcov"],
      // The published library files (see "files" in package.json)
      include: [
        "src/social-share-button.js",
        "src/social-share-analytics.js",
        "src/social-share-button-qr.js",
        "src/social-share-button-react.jsx",
        "src/social-share-button-preact.jsx",
        "src/social-share-button-qwik.tsx",
      ],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
