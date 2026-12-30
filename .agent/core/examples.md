# Coding Patterns

Patterns to follow in `src/` and `tests/`. The [README](../../README.md#-quick-start-guide) has full integration examples for each framework.

## Load the library

With npm, import the class. With a `<script>` tag, use the global. Loading the core sets `window.SocialShareButton` in both cases.

```javascript
// npm
import SocialShareButton from "@aossie-org/social-share-button";
const button = new SocialShareButton({ container: "#share-button" });

// <script> tag
const button = new window.SocialShareButton({ container: "#share-button" });
```

The wrappers and the QR extension read the global, so load the core before them.

## Destroy what you mount

Return a cleanup function from the effect. Without it, an effect that runs again gets the old instance back with its old options, because the container still holds one.

```jsx
import { useEffect, useRef } from "react";

export function ShareButton() {
  const containerRef = useRef(null);

  useEffect(() => {
    if (!window.SocialShareButton) return;
    const button = new window.SocialShareButton({ container: containerRef.current });
    return () => button.destroy();
  }, []);

  return <div ref={containerRef} />;
}
```

`url` and `title` are left out on purpose, so the button follows client-side navigation.

## Recreate the instance to change its look

```javascript
// Bad: the option changes, but the page does not
button.updateOptions({ theme: "light" });

// Good
button.destroy();
button = new window.SocialShareButton({ ...options, theme: "light" });
```

## Treat option values as untrusted

```javascript
// Bad: a page can inject markup through data-button-text
button.innerHTML = `<span>${this.options.buttonText}</span>`;

// Good: set text as text
const label = document.createElement("span");
label.textContent = this.options.buttonText;

// Good: allow only known values before they reach markup
const position = SAFE_MODAL_POSITIONS.includes(this.options.modalPosition)
  ? this.options.modalPosition
  : "center";
```

## Register listeners and timers so `destroy()` can remove them

```javascript
// Good: tracked in this.listeners and removed by destroy()
this.addEventListener(copyBtn, "click", () => this.copyLink());

// Bad: outlives the instance
copyBtn.addEventListener("click", () => this.copyLink());
```

Keep each timer ID on the instance, clear it in `destroy()`, and check `isDestroyed` in async callbacks:

```javascript
navigator.clipboard.writeText(this.options.url).then(() => {
  if (this.isDestroyed) return;
  // Safe to update the page here
});
```

## Send events through `_emit()`

```javascript
// Good: respects `analytics: false` and reaches all three delivery paths
this._emit("social_share_click", "share", { platform });

// Bad: the library must never send data itself
fetch("/analytics", { method: "POST", body: JSON.stringify({ platform }) });
```

## Test behavior, using the shared helpers

`tests/social-share-button.test.js` creates a fresh `container`, uses fake timers and cleans up after each test. Use its `create()` helper:

```javascript
it("unlocks page scrolling when the modal has closed", () => {
  const btn = create();
  btn.openModal();
  expect(document.body.style.overflow).toBe("hidden");

  btn.closeModal();
  vi.advanceTimersByTime(200); // closing is animated
  expect(document.body.style.overflow).toBe("");
});
```

Use a [fast-check](https://fast-check.dev) property test when the input can be almost anything, such as URLs and titles.

## Comments

CodeRabbit asks for short inline comments in `src/` where the reason is not obvious, such as guards, race conditions and cleanup. Do not describe what the code already says.
