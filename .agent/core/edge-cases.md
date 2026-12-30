# Edge Cases

Behavior that has surprised contributors or that is easy to break. Check the relevant section before changing the library.

## Instances and containers

- **A second `new` on the same container returns the first instance.** The new options are ignored, without a warning. To apply different options, call `updateOptions()`, or `destroy()` and create it again.
- **A selector that matches nothing gives an inert instance.** `modal` is `null` and nothing is registered. `openModal()` does nothing, but `copyLink()` throws. Create the button after its container exists.
- **Moving a container destroys its button.** The DOM observer sees a move as a removal. `[data-social-share]` elements get a new button automatically; buttons created in code do not.
- **`destroy()` must stay safe to call twice.** Wrappers, host code and the DOM observer can all call it on the same instance.

## Options

- **`updateOptions()` does not redraw.** Changing `theme`, `platforms`, `buttonText`, `buttonStyle`, `customClass`, `modalPosition`, `modalStyle` or `showButton` updates `options` but not the page. Only the URL field, `labels`, `buttonColor`, `buttonHoverColor` and an open preview refresh.
- **Passing `url` or `title` turns off route tracking for that field.** An instance follows client-side navigation only for fields that were left out.
- **`updateOptions({ url: undefined })` turns route tracking back on** and shares the current page. The same works for `title`. The wrappers rely on this, so they pass `undefined` for an unset `url` or `title`, never `window.location.href`.
- **`updateOptions({ url: "" })` shares an empty URL** until the next route change turns tracking back on.
- **The default platforms are not all platforms.** `email` and `qrcode` must be requested. The Preact and Qwik defaults also leave out `pinterest`.
- **Unknown platform names are dropped silently**, and an unknown `modalPosition` (including `top`) falls back to `center`.
- **`hashtags` must be an array.** A string throws in `getShareURL()`.

## Modal and timing

- **Closing takes 200 ms.** Until then `isModalOpen` is still `true` and page scrolling is still locked. Tests must advance timers.
- **Release the scroll lock once per instance.** `ownsBodyLock` ensures this. Any new way to close the modal must respect it, or scrolling stays locked for the whole page.
- **Async work can finish after `destroy()`.** Check `isDestroyed` in promise callbacks, and clear every timer in `destroy()`.
- **The modal uses `z-index: 99999` on `document.body`.** It appears underneath a native `<dialog>` opened with `showModal()`.

## Preview modal

- **The page's meta tags describe only this page.** They fill the preview when the shared URL is the current page or its canonical address. Otherwise the image and description of the wrong page would appear.
- **A copied element loses its ids, `name` attributes and anything that runs.** Duplicate ids break lookups, a second radio button with the same name unchecks the original, and a copied `[data-social-share]` would create another button. Styles that rely on an id or on a parent element do not reach the copy.
- **A copied `<canvas>` is blank.** Pass an `image` for charts drawn on a canvas.
- **Prefix every class with `social-share-`.** The preview modal once used `center`, and Wikipedia's own `.center` rule rearranged it. The default modal still uses the plain names `center` and `bottom`, which sites may rely on.
- **Render the preview before showing the overlay.** An invalid `preview.element` selector throws, and must not leave an invisible overlay on top of the page.
- **Wrappers call `updateOptions()` on every render.** An open preview is redrawn only if a value inside `preview`, the URL or the description changed. Otherwise its image would flicker. The instance keeps its own copy of `preview`, so a caller that changes the same object is noticed.
- **Two dialogs can be open at once.** Both hear every key press, so only the topmost one may keep Tab inside itself.

## Sharing

- **Share text holds only what the site owner wrote.** Never add greetings, emoji or promotional wording to `_getShareText()`.
- **`message` replaces the whole default text, hashtags included.** On Reddit it becomes the post title. LinkedIn and Discord ignore it, because they take only a link.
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

| Issue                                                              | Effect                                                  |
| ------------------------------------------------------------------ | ------------------------------------------------------- |
| [#161](https://github.com/AOSSIE-Org/SocialShareButton/issues/161) | Discord reports success even if copying the link failed |
