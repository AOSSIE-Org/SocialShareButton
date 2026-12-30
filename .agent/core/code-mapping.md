# Code Mapping

The [README](../../README.md#-project-structure) shows the directory tree. This guide lists the files that must change together, because most of these links are not enforced by a test.

## Adding a share platform

1. `src/social-share-button.js`
   - `getPlatformsHTML()`: add the name, color and SVG path. A platform missing here is silently dropped.
   - `getShareURL()`: add the share URL. A platform missing here renders a button that only emits `social_share_error`.
   - Constructor defaults: add it only if it should appear when `platforms` is not set. Then update the default list in all three wrappers too.
2. `tests/social-share-button.test.js`: add it to `PLATFORMS` and cover its URL.
3. `landing-page/src/`: the build fails if the label or color is missing.
   - `lib/platforms.ts`: add it to `platformIds` and `platformLabels`.
   - `components/sections/Features.tsx`: add it to `platformColors`.
   - `messages/en.json` and `messages/hi.json`: add its name where the platforms are listed, and update the count in `Features.platforms.title`.
4. Docs: the platform list and per-platform message list in `README.md`, plus `llms.txt` and `.well-known/ai-plugin.json` in `landing-page/public/`.

## Adding or changing an option

1. `src/social-share-button.js`
   - Constructor: set the default.
   - `updateOptions()`: decide whether the change should appear on a live instance, and implement it if so.
   - `autoInitElement()`: add a `data-*` attribute if the value can be written as a string.
2. Wrappers:
   - React: the prop, the constructor call, the `updateOptions` call and the effect's dependency array.
   - Preact: the prop, `latestOptionsRef`, the `updateOptions` call and the dependency array.
   - Qwik: the `Props` interface and the constructor call. If a change must reach a live button, also add `track(() => props.<option>)` next to the one for `labels`. A tracked change recreates the instance; without it, the button keeps the old value.
3. `tests/social-share-button.test.js`: cover the default, a custom value and invalid input.
4. Docs: the options table in `README.md`, `landing-page/public/llms.txt`, and `landing-page/src/content/install.ts` if a snippet changes.
5. `landing-page/src/lib/social-share-button.ts`: extend the types if the website uses the option.

The wrappers do not support every option today. React has no `showButton`. Qwik has no `showButton`, custom colors or analytics options.

## Adding or changing an analytics event

1. `src/social-share-button.js`: call `_emit()`. If the payload shape changes, increase `ANALYTICS_SCHEMA_VERSION`.
2. `src/social-share-analytics.js`: update the event list in the header comment, and any adapter that should forward a new field.
3. `tests/`: cover the event and its payload.
4. `.github/copilot/integrate-analytics.prompt.md`: update the event reference.

## Adding a file to `src/`

- Add it to `files` in `package.json`, or npm will not ship it. If users import it, add it to `exports` too.
- Add it to `coverage.include` in `vitest.config.js`, or the 90% gate will not measure it.
- If the website needs it, add it to `landing-page/scripts/sync-library.mjs`, which copies only the core JS and CSS.

## Files you should not edit by hand

| Path                          | Why                                                               |
| ----------------------------- | ----------------------------------------------------------------- |
| `landing-page/public/vendor/` | Copied from `src/` before every website dev run and build         |
| `skills/`                     | Verbatim copies from the AOSSIE template repository               |
| `security-reviews/`, `DCO.md` | Published verbatim                                                |
| `badges/`                     | Committed to `main` by the `update-badges` job in `seo-audit.yml` |
