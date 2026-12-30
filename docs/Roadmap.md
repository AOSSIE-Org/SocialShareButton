# Roadmap

SocialShareButton aims to be the easiest share button to add to any website: one small MIT-licensed package that works from a script tag or npm, needs no dependencies and never collects data.

This is a plan, not a promise. There are no dates, because volunteers do the work. To suggest a change, talk to us in the [Discord project channel](https://discord.com/channels/1022871757289422898/1479012884209078365).

## Principles

- **Existing sites keep working.** Options, methods, events and import paths change only in a major version. Sites load this library from a CDN and npm.
- **One package.** Framework components and extras are optional entry points of `@aossie-org/social-share-button`.
- **No dependencies and no build step.** The files in `src/` are the files people use. See the [architecture guide](../.agent/core/architecture.md).
- **Private by design.** The library emits events and never sends them anywhere.
- **Finish before adding.** A feature is done when it has tests, documentation and someone to maintain it.

## Where we are

Last checked on 2026-12-30. The latest release is v1.2.0.

**Available today**

- Nine platforms (WhatsApp, Facebook, X, LinkedIn, Telegram, Reddit, Pinterest, Discord and email), plus an optional QR code
- Setup in JavaScript or with `data-social-share` attributes
- React, Preact and Qwik components
- Dark and light themes, custom colors and translatable labels
- Analytics events, with adapters for GA4, Mixpanel, Segment, Plausible and PostHog

**Merged, but not released on npm yet**

- The MIT license. npm versions up to 1.2.0 are GPL-3.0.
- The preview dialog, `modalStyle: "preview"`
- The Google Tag Manager adapter

**Known gaps**

- WhatsApp, Telegram and email shares include a built-in promotional message that site owners can't change.
- There are no TypeScript types.
- The React and Preact components are JSX source, so they fail in bundlers that don't compile JSX inside `node_modules`.
- There is no Vue component.
- The default dialog lacks a dialog role and focus handling. The preview dialog has both.
- Changing the theme means destroying the button and creating it again.
- `social_share_success` is sent even when the browser blocks the popup.

## Plan

### 1.3: First MIT release

**Goal:** anyone can use the library, and it shares only what the site owner wants to say.

- [ ] Remove the promotional text from the default messages
- [ ] Add a `message` option to set the text, for all platforms or for each one
- [ ] Link to jsDelivr's minified files in the README, the website and the integration prompt. For the current code, this cuts JS and CSS from about 22 KB to 14 KB gzipped.
- [x] Add a Google Tag Manager adapter ([#270](https://github.com/AOSSIE-Org/SocialShareButton/issues/270))
- [ ] Publish to npm under MIT

**Done when:** npm shows the MIT license, and a share contains no text that the site owner didn't choose.

### 1.4: Ready for modern apps

**Goal:** React, Vue and TypeScript developers can install the package and use it without workarounds.

- [ ] Add TypeScript types for the library, the components and the adapters ([#233](https://github.com/AOSSIE-Org/SocialShareButton/issues/233)). They also become the written record of the public API.
- [ ] Publish the React and Preact components as plain JavaScript. The old import paths keep working.
- [ ] Add a Vue component that also works in Nuxt ([#48](https://github.com/AOSSIE-Org/SocialShareButton/issues/48))
- [ ] Let `updateOptions()` change the theme, and add `theme: "auto"` to follow the visitor's system
- [ ] Make it easy to open the dialog from your own button in React and Vue
- [ ] Document the React component for Remix and React Router ([#55](https://github.com/AOSSIE-Org/SocialShareButton/issues/55))

**Done when:** new Vite, Next.js and Nuxt apps can use the typed component straight from npm.

### 1.5: Works for everyone

**Goal:** the dialog works well with a keyboard, a screen reader and a phone.

- [ ] Give the default dialog the dialog role and focus handling that the preview dialog has
- [ ] Respect `prefers-reduced-motion`
- [ ] Check both dialogs for accessibility problems in CI
- [ ] Add an option to use the device's own share menu, with our dialog as the fallback
- [ ] Send `social_share_success` only when the share page could open, or document what it means ([#161](https://github.com/AOSSIE-Org/SocialShareButton/issues/161))
- [ ] Add a size limit to CI: 15 KB for the minified and gzipped JS and CSS. Extras stay in separate files.

**Done when:** both dialogs pass the accessibility checks in CI and can be used with only a keyboard.

### Public launch

Announce the library widely after 1.5, when a first-time visitor can succeed on their own.

- [ ] Add live examples for plain HTML, React, Vue and Next.js that people can open and edit
- [ ] Add an honest comparison with other share libraries to the website
- [ ] Record a tutorial video ([#94](https://github.com/AOSSIE-Org/SocialShareButton/issues/94))
- [ ] Complete the "Launch" section of [AOSSIE's project requirements](https://github.com/AOSSIE-Org/Info/blob/main/ProjectRequirements.md)

### 1.6: Easy to extend

**Goal:** people can add what they need without waiting for us.

- [ ] Add `SocialShareButton.registerPlatform()`, and move the QR code extension to it
- [ ] Add Bluesky as the first platform built with it
- [ ] Support the same documented `--ssb-*` CSS variables in both dialogs
- [ ] Write one guide for sites that use a script tag: WordPress ([#52](https://github.com/AOSSIE-Org/SocialShareButton/issues/52)), Hugo and Jekyll ([#51](https://github.com/AOSSIE-Org/SocialShareButton/issues/51)), Rails, Django and Laravel ([#53](https://github.com/AOSSIE-Org/SocialShareButton/issues/53)), Alpine.js ([#49](https://github.com/AOSSIE-Org/SocialShareButton/issues/49)) and Astro ([#46](https://github.com/AOSSIE-Org/SocialShareButton/issues/46))

**Done when:** a new platform can be added from outside the package, without changing the library.

## Not now

We may return to these when someone commits to maintaining them and real users ask for them.

| Idea                                                                                                                                                                 | Why not now                                                                      |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| Monorepo and separate `@social-share/*` packages                                                                                                                     | More releases to maintain, with little benefit for a library this small          |
| Solid ([#54](https://github.com/AOSSIE-Org/SocialShareButton/issues/54)) and SvelteKit ([#47](https://github.com/AOSSIE-Org/SocialShareButton/issues/47)) components | Each one needs a maintainer. Both frameworks can call the library directly       |
| Web component ([#50](https://github.com/AOSSIE-Org/SocialShareButton/issues/50))                                                                                     | `data-social-share` already covers plain HTML                                    |
| Theme Designer                                                                                                                                                       | CSS variables come first                                                         |
| Share text generated from the page ([#26](https://github.com/AOSSIE-Org/SocialShareButton/issues/26))                                                                | The `message` option comes first                                                 |
| WordPress plugin, Rails gem and similar packages                                                                                                                     | A guide covers them without another package to maintain                          |
| Analytics dashboard, consent manager and session IDs                                                                                                                 | The library doesn't collect data. Sites can already turn events on after consent |

## How to help

Pick an unchecked item from the **earliest** unfinished release, and ask on Discord before you start. Then follow the [contribution workflow](../.agent/instructions/workflow.md).

| If you know              | Good places to start                                        |
| ------------------------ | ----------------------------------------------------------- |
| JavaScript               | The `message` option and theme changes                      |
| TypeScript               | Types for the library and components                        |
| React or Vue             | The components, and opening the dialog from your own button |
| Accessibility            | The default dialog, and the checks in CI                    |
| Writing or making videos | Examples, guides and the tutorial video                     |
