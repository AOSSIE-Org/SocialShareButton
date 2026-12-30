# Architecture

This guide covers the library in `src/`. For the website's architecture (routing, i18n, theming), see [AGENTS.md](../../AGENTS.md) and [landing-page/README.md](../../landing-page/README.md).

## Layers

| File                                         | Role                                                                                       | Depends on                                            |
| -------------------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------- |
| `src/social-share-button.js`                 | Core class: options, DOM, share URLs, modal, events, auto-init                             | Nothing                                               |
| `src/social-share-button.css`                | Button, modal, dark/light themes, responsive rules                                         | Class names set by the core                           |
| `src/social-share-analytics.js`              | Optional adapters (GA4, Google Tag Manager, Mixpanel, Segment, Plausible, PostHog, custom) | The payload emitted by the core                       |
| `src/social-share-button-qr.js`              | Optional QR extension; patches methods on the core's prototype                             | The core, plus `qrcode-generator` loaded on first use |
| `src/social-share-button-{react,preact}.jsx` | Optional wrappers                                                                          | The framework, plus `window.SocialShareButton`        |
| `src/social-share-button-qwik.tsx`           | Optional wrapper                                                                           | The framework, plus `window.SocialShareButton`        |
| `src/*.mjs`                                  | npm entry points for `import`; they only re-export the `.js` files                         | The matching `.js` file                               |

Dependencies point one way: wrappers and extensions know about the core, and the core never knows about them. Framework-specific behavior belongs in a wrapper.

## Boundaries

1. **No runtime dependencies.** `package.json` has no `dependencies`, and `src/` must not import npm packages. The wrappers import only their own framework.
2. **No build step.** The files in `src/` are what jsDelivr and npm serve. Write JavaScript that browsers run as is.
3. **The core is a classic script.** It must work from a plain `<script>` tag and set `window.SocialShareButton`. An `export` statement is a syntax error in a classic script, so it would break every CDN user. Exports for npm go in the `.mjs` files. `src/package.json` marks the `.js` files as CommonJS, which makes their `module.exports` work.
4. **Safe to load without a DOM.** Server rendering can evaluate the file, so guard `window` and `document` at load time and in the constructor.
5. **No data collection.** The core emits events and never sends them anywhere. Only the host site forwards data.

## Instance lifecycle

```text
new SocialShareButton(options)
  ├─ container already has an instance → return that instance, ignore the new options
  ├─ container given but not found     → return an inert instance (no DOM, not registered)
  └─ otherwise → register the instance → init()
                   createButton() → createModal() → attachEvents() → applyCustomColors()

updateOptions(options)  merges options; refreshes only the URL field, labels, custom colors and an open preview
destroy()               removes listeners, timers, DOM, the scroll lock and the registration
```

- The button goes inside the container. The modal is appended to `document.body`.
- `modalStyle` picks the modal's markup once, in `createModal()`. `previewCard` is set only for `"preview"`, so test that field rather than the option, which `updateOptions()` can change later.
- The preview card is filled by `_renderPreview()` each time the modal opens, so nothing is copied or loaded before then.
- `SocialShareButton.instances` holds every live instance.
- `openModalCount` and `originalBodyOverflow` are shared by all instances, so page scrolling returns only when the last open modal closes.

## Share flow

```text
platform click → share(platform) → getShareURL(platform)
  ├─ no URL → emit social_share_error
  └─ URL    → emit social_share_click
              → discord: copy the link, open Discord
                email:   navigate the current tab to mailto:
                others:  open a popup window
              → emit social_share_success → onShare(platform, url)
```

Each emitted event takes three paths: a bubbling `social-share` DOM event, the `onAnalytics` callback, and `track()` on each entry in `analyticsPlugins`. An error in the callback or a plugin does not stop the others.

## Page-wide effects

Loading the core changes the page even before anyone creates a button:

- It wraps `history.pushState` and `history.replaceState`, and listens for `popstate` and `hashchange`. About 50 ms after a route change, it refreshes the URL and title of instances that were not given their own.
- It scans for `[data-social-share]` elements and creates a button in each one.
- It watches `document.body` for DOM changes. It creates buttons for added `[data-social-share]` elements, and destroys an instance when its container is removed.

Keep this code cheap: it runs on every DOM change of the host page.
