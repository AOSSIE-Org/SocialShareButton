# Edge Cases

Behavior that has surprised contributors or that is easy to break. Check the relevant section before changing the library.

## Instances and containers

- **A second `new` on the same container returns the first instance.** The new options are ignored, without a warning. To apply different options, call `updateOptions()`, or `destroy()` and create it again.
- **A selector that matches nothing gives an inert instance.** `modal` is `null` and nothing is registered. `openModal()` does nothing, but `copyLink()` throws. Create the button after its container exists.
- **Moving a container destroys its button.** The DOM observer sees a move as a removal. `[data-social-share]` elements get a new button automatically; buttons created in code do not.
- **`destroy()` must stay safe to call twice.** Wrappers, host code and the DOM observer can all call it on the same instance.

## Options

- **`updateOptions()` does not redraw.** Changing `theme`, `platforms`, `buttonText`, `buttonStyle`, `customClass`, `modalPosition` or `showButton` updates `options` but not the page. Only the URL field, `labels`, `buttonColor` and `buttonHoverColor` refresh.
- **Passing `url` or `title` turns off route tracking for that field.** An instance follows client-side navigation only for fields that were left out.
- **`updateOptions({ url: "" })` shares an empty URL** until the next route change turns tracking back on.
- **The default platforms are not all platforms.** `email` and `qrcode` must be requested. The Preact and Qwik defaults also leave out `pinterest`.
- **Unknown platform names are dropped silently**, and an unknown `modalPosition` (including `top`) falls back to `center`.
- **`hashtags` must be an array.** A string throws in `getShareURL()`.

## Modal and timing

- **Closing takes 200 ms.** Until then `isModalOpen` is still `true` and page scrolling is still locked. Tests must advance timers.
- **Release the scroll lock once per instance.** `ownsBodyLock` ensures this. Any new way to close the modal must respect it, or scrolling stays locked for the whole page.
- **Async work can finish after `destroy()`.** Check `isDestroyed` in promise callbacks, and clear every timer in `destroy()`.
- **The modal uses `z-index: 99999` on `document.body`.** It appears underneath a native `<dialog>` opened with `showModal()`.

## Sharing

- **`social_share_success` means the share was started, not completed.** It fires even when the browser blocks the popup.
- **A blocked popup cannot be detected from `window.open()` here.** The call uses `noopener`, which makes it return `null` every time. Do not remove `noopener` just to detect blocking: it stops the opened page from controlling the host page.
- **Discord has no share URL.** The library copies the link and opens Discord, so clipboard failures matter there.
- **Email navigates the current tab** to a `mailto:` link.

## Security

- **Option values can come from page content** through `data-*` attributes. Never put one into `innerHTML`. Use `textContent`, or check it against a fixed list as `modalPosition` does.
- **Encode every value in a share URL** with `encodeURIComponent()`. Property tests check that user text cannot add query parameters.

## Repository

- **Windows checkouts can fail `format:check` on files you did not touch.** With `core.autocrlf=true`, Git checks files out with CRLF, while Prettier requires LF. See [setup.md](../instructions/setup.md#windows-line-endings).
- **A few files already fail `format:check` on `main`.** CI does not run it. Format the files you change, and leave unrelated files out of your PR.
- **Pushing a change to `VERSION` on `main` starts a release.** Never change it in a feature PR, and check for it in template-sync PRs.

## Open bugs

Check whether these are fixed before you build on the affected code:

| Issue                                                              | Effect                                                                                       |
| ------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| [#234](https://github.com/AOSSIE-Org/SocialShareButton/issues/234) | `import SocialShareButton from "@aossie-org/social-share-button"` fails: nothing is exported |
| [#266](https://github.com/AOSSIE-Org/SocialShareButton/issues/266) | The wrappers always pass a URL, so they keep sharing the first page after navigation         |
| [#161](https://github.com/AOSSIE-Org/SocialShareButton/issues/161) | Discord reports success even if copying the link failed                                      |
| [#274](https://github.com/AOSSIE-Org/SocialShareButton/issues/274) | The QR extension can show an old code after a URL change, and hides load errors              |
