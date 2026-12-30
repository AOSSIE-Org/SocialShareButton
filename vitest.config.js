import { defineConfig } from "vitest/config";

/** The wrappers contain JSX without naming a runtime, and one Vite config has only one default. */
const preactJsx = {
  name: "preact-jsx",
  enforce: "pre",
  transform: (code, id) =>
    id.includes("social-share-button-preact.jsx")
      ? { code: `/** @jsxImportSource preact */ ${code}`, map: null }
      : null,
};

export default defineConfig({
  plugins: [preactJsx],
  esbuild: { jsx: "automatic" },
  test: {
    environment: "jsdom",
    include: ["tests/**/*.test.js"],
    coverage: {
      provider: "v8",
      reporter: ["text", "json-summary", "lcov"],
      // The published library files (see "files" in package.json). The Qwik wrapper is left out:
      // it only runs after Qwik's own compiler, which these tests do not use.
      include: [
        "src/social-share-button.js",
        "src/social-share-analytics.js",
        "src/social-share-button-qr.js",
        "src/social-share-button-react.jsx",
        "src/social-share-button-preact.jsx",
      ],
      thresholds: { lines: 90, functions: 90, branches: 90, statements: 90 },
    },
  },
});
