# Testing

New behavior needs tests, in both the library and the website. The [testing policy](../../CONTRIBUTING.md#testing-policy) defines what is required.

## Commands

| Where           | Command                 | What it does                            | In CI |
| --------------- | ----------------------- | --------------------------------------- | ----- |
| Repository root | `pnpm test`             | Library tests                           | No    |
| Repository root | `pnpm test:coverage`    | Library tests with a 90% coverage gate  | Yes   |
| Repository root | `pnpm test:types`       | Checks the TypeScript types             | Yes   |
| Repository root | `pnpm format:check`     | Prettier check                          | No    |
| `landing-page/` | `npm run lint`          | ESLint                                  | Yes   |
| `landing-page/` | `npm run test:coverage` | Website tests with a 90% coverage gate  | Yes   |
| `landing-page/` | `npm run build`         | Static export, using the current `src/` | Yes   |

To run part of the library suite:

```bash
pnpm vitest run tests/social-share-button.test.js -t "modal"
```

A change to `src/` can break the website, so run its tests and build as well.

## Writing library tests

- Import the file for its side effect, then use the global it sets:
  - `social-share-button.js` sets `window.SocialShareButton`.
  - `social-share-analytics.js` sets `window.SocialShareAnalytics`.
  - `social-share-button-qr.js` sets no global. Import it after `social-share-button.js`, which it patches.
- `tests/package-exports.test.js` imports the package by name in plain Node. Extend it when you change `exports` in `package.json`. Do not test imports inside Vitest: it adds a default export to CommonJS files, so a broken import can pass.
- `tests/social-share-button.test.js` turns on fake timers in `beforeEach` and restores real ones in `afterEach`. In a new file that needs them, do the same with `vi.useFakeTimers()` and `vi.useRealTimers()`. Otherwise, advancing timers throws an error.
- With fake timers on, advance them for opening (10 ms), closing (200 ms), copy feedback (2 s), route changes (50 ms) and auto-init (10 ms).
- For auto-init and container removal, use `await vi.advanceTimersByTimeAsync(20)`. The synchronous version does not let the DOM observer run.
- Test that untrusted text stays text, and that values survive URL encoding.
- `tests/social-share-button-wrappers.test.js` runs the same tests against the React and Preact wrappers, with the real library. Add wrapper behavior there, so that both stay the same.
- `tests/social-share-button-qwik.test.js` covers the Qwik wrapper. It runs as a separate project in `vitest.config.js`, because it needs Qwik's own compiler, which breaks the other wrappers.
- `tests/shadcn-registry.test.js` runs `registry/share-button.tsx` with a stand-in for the project's button. Installing it has no test: after a change, run `npx shadcn@latest registry validate`, then add the component to a new shadcn project and build it.
- `tests/types/` holds code that is only type-checked, never run. It imports the package by name, as users do. Put `// @ts-expect-error` above code that must be rejected: the check fails if TypeScript accepts it.
- For a bug fix, add a test that fails without the fix.

## Writing website tests

- Render components with React Testing Library in jsdom, inside `NextIntlClientProvider` with the real message catalogs.
- Assert behavior (text, links, ARIA state, interactions) in both locales. Do not use snapshots.
- Coverage is measured on all of `landing-page/src/**/*.{ts,tsx}`. The only exclusion is type declaration files, listed with its reason in [`vitest.config.mts`](../../landing-page/vitest.config.mts). Do not add exclusions to reach 90%.
- The message-catalog tests check that `en.json` and `hi.json` keep the same keys, ICU arguments and tags.

## What the coverage gate does not cover

The CSS has no tests, so it can break while CI stays green. The wrapper tests run in jsdom, not in a real app. Test changes to the CSS and the wrappers by hand as well, and say in the PR what you tested.

## Manual check

For any change to `src/`, open `index.html` with the browser console visible:

1. Open the modal, then close it with the ✕ button, the Escape key and a click outside it.
2. Click each platform and check the URL and text that open.
3. Copy the link and paste it somewhere.
4. Check that the page scrolls again after the modal closes.
5. Try the dark and light themes, and a narrow mobile width.
6. Confirm there are no console errors.
