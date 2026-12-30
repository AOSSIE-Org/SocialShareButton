# Code Mapping

This guide shows where things are, and lists the files that must change together, because most of these links are not enforced by a test.

## Project structure

```text
├── .agent/                      # Contributor guides: architecture, setup, testing, CI, releases
├── .github/
│   ├── ISSUE_TEMPLATE/          # Bug, feature and good-first-issue templates
│   ├── copilot/                 # AI-agent prompts for integrating the library
│   └── workflows/               # CI, GitHub Pages deploy, SEO audit, labels, template sync
├── src/                         # 📦 The library (published to npm / jsDelivr)
│   ├── social-share-button.js           # Core (.mjs is its npm entry point)
│   ├── social-share-button.css          # Styles
│   ├── social-share-analytics.js        # Optional analytics adapters (.mjs is its npm entry point)
│   ├── social-share-button-qr.js        # Optional QR code extension
│   ├── social-share-button-{react,preact,qwik}.*  # Optional framework wrappers
│   └── *.d.ts, *.d.mts                  # TypeScript types; options and events are in social-share-types.d.ts
├── registry/share-button.tsx    # React component that `npx shadcn add` copies into a project
├── registry.json                # Describes that component to the shadcn CLI
├── context7.json                # What Context7 indexes for AI coding agents: the README and new files in docs/
├── index.html                   # Local demo page for the library
├── docs/                        # Roadmap and guides
├── public/readme/               # Images used in README.md
├── landing-page/                # 🌐 The website (Next.js 16)
│   ├── next.config.ts           # Static export + next-intl; injects library version & size
│   ├── scripts/sync-library.mjs # Copies ../src into public/vendor before dev/build
│   ├── public/
│   │   ├── .well-known/         # ai-plugin.json, assetlinks.json
│   │   ├── brand/               # Brand.md, logos, favicon, Open Graph image
│   │   └── llms.txt, robots.txt, openapi.yaml, site.webmanifest
│   └── src/
│       ├── app/
│       │   ├── (default)/       # "/" — default locale (English), canonical
│       │   ├── [locale]/        # "/en", "/hi" + localized error & not-found pages
│       │   ├── globals.css      # Tailwind v4 theme tokens (light/dark)
│       │   └── sitemap.ts       # Localized sitemap
│       ├── components/          # site/, sections/, demo/, ui/, providers/
│       ├── config/              # languages.ts, site.ts
│       ├── content/install.ts   # Per-framework installation snippets
│       ├── i18n/                # routing, request, navigation, metadata, messages
│       ├── lib/                 # Library constants and React bindings
│       └── messages/            # en.json, hi.json
├── AGENTS.md / CLAUDE.md        # Guidance for AI coding agents
├── BestPracticesChecklist.md    # OpenSSF-based checklist
├── CONTRIBUTING.md, MAINTAINERS.md, SECURITY.md
├── COPYRIGHT.md, DCO.md, LICENSE
└── .coderabbit.yaml             # CodeRabbit AI review configuration
```

## Adding a share platform

1. `src/social-share-button.js`
   - `getPlatformsHTML()`: add the name, color and SVG path. A platform missing here is silently dropped.
   - `getShareURL()`: add the share URL. A platform missing here renders a button that only emits `social_share_error`.
   - Constructor defaults: add it only if it should appear when `platforms` is not set. Then update the default list in all three wrappers too.
2. `src/social-share-types.d.ts`: add it to `SocialSharePlatform`.
3. `tests/social-share-button.test.js`: add it to `PLATFORMS` and cover its URL.
4. `landing-page/src/`: the build fails if the label or color is missing.
   - `lib/platforms.ts`: add it to `platformIds` and `platformLabels`.
   - `components/sections/Features.tsx`: add it to `platformColors`.
   - `messages/en.json` and `messages/hi.json`: add its name where the platforms are listed, and update the count in `Features.platforms.title`.
5. Docs: the platform list and the "What each platform receives" table in `README.md`, plus `llms.txt` and `.well-known/ai-plugin.json` in `landing-page/public/`.

## Adding or changing an option

1. `src/social-share-button.js`
   - Constructor: set the default.
   - `updateOptions()`: decide whether the change should appear on a live instance, and implement it if so.
   - `autoInitElement()`: add a `data-*` attribute if the value can be written as a string.
2. `src/social-share-types.d.ts`: add it to `SocialShareButtonOptions`. This covers the React and Preact components too.
3. Wrappers:
   - React: the prop, the constructor call, the `updateOptions` call and the effect's dependency array.
   - Preact: the prop, `latestOptionsRef`, the `updateOptions` call and the dependency array.
   - Qwik: the `Props` interface and the constructor call. If a change must reach a live button, also add `track(() => props.<option>)` next to the one for `labels`. A tracked change recreates the instance; without it, the button keeps the old value. `preview` and `message` have their own task that calls `updateOptions()` instead, so an open popup stays open.
4. `tests/social-share-button.test.js`: cover the default, a custom value and invalid input. If the wrappers do more than pass the option on, cover that in `tests/social-share-button-wrappers.test.js`.
5. Docs: the options tables under "Configuration" and "Analytics" in `README.md`, `landing-page/public/llms.txt`, and `landing-page/src/content/install.ts` if a snippet changes.
6. `landing-page/src/lib/social-share-button.ts`: extend the types if the website uses the option.
7. `registry/share-button.tsx`: add it to `ShareOptions` after it is released. The component runs the version on npm, not the code in `src/`.

The wrappers do not support every option today. React has no `showButton`. Qwik has no `showButton`, custom colors or analytics options.

## Adding or changing an analytics event

1. `src/social-share-button.js`: call `_emit()`. If the payload shape changes, increase `ANALYTICS_SCHEMA_VERSION`.
2. `src/social-share-analytics.js`: update the event list in the header comment, and any adapter that should forward a new field.
3. `src/social-share-types.d.ts`: update `SocialShareAnalyticsPayload`. New adapters go in `src/social-share-analytics.d.ts`.
4. `tests/`: cover the event and its payload.
5. `.github/copilot/integrate-analytics.prompt.md`: update the event reference.

## Adding a file to `src/`

- Add it to `files` in `package.json`, or npm will not ship it. If users import it, add it to `exports` too.
- If users import it, add its types next to it: `.d.ts` for a `.js` or `.jsx` file, `.d.mts` for an `.mjs` file. A component needs both, as in the `./react` entry of `exports`: its `.jsx` file is an ES module, but TypeScript takes a lone `.d.ts` in `src/` for CommonJS. Otherwise, TypeScript finds them by that name, not through `types` in `package.json`. Then use it in `tests/types/`.
- Add it to `coverage.include` in `vitest.config.js`, or the 90% gate will not measure it.
- If the website needs it, add it to `landing-page/scripts/sync-library.mjs`, which copies only the core JS and CSS.

## Files you should not edit by hand

| Path                          | Why                                                               |
| ----------------------------- | ----------------------------------------------------------------- |
| `landing-page/public/vendor/` | Copied from `src/` before every website dev run and build         |
| `skills/`                     | Verbatim copies from the AOSSIE template repository               |
| `security-reviews/`, `DCO.md` | Published verbatim                                                |
| `badges/`                     | Committed to `main` by the `update-badges` job in `seo-audit.yml` |
