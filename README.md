<!-- Don't delete it -->
<div id="readme-top"></div>

<div align="center">

<img src="landing-page/public/brand/icons/social-share-button-mark.svg" alt="Social Share Button" width="96">

# Social Share Button

**Add a share button to any website with one script and one stylesheet.**

[![Try the live demo](https://img.shields.io/badge/Try_the_live_demo-16a34a?style=for-the-badge)](https://social-share-button.aossie.org)

[![npm version](https://img.shields.io/npm/v/@aossie-org/social-share-button?label=npm&color=16a34a)](https://www.npmjs.com/package/@aossie-org/social-share-button)
[![Size, minified and gzipped](https://img.shields.io/bundlejs/size/%40aossie-org/social-share-button?label=min%2Bgzip&color=16a34a)](https://bundlejs.com/?q=@aossie-org/social-share-button)
[![Dependencies: 0](https://img.shields.io/badge/dependencies-0-16a34a)](package.json)
[![jsDelivr requests](https://img.shields.io/jsdelivr/gh/hm/AOSSIE-Org/SocialShareButton?color=2f5fd0)](https://www.jsdelivr.com/package/gh/AOSSIE-Org/SocialShareButton)
[![License: MIT](https://img.shields.io/badge/license-MIT-2f5fd0)](LICENSE)
[![Discord](https://img.shields.io/discord/1022871757289422898?label=Discord&logo=discord&logoColor=white&color=5865f2)](https://discord.gg/hjUhu33uAn)

[![Tests](https://img.shields.io/github/actions/workflow/status/AOSSIE-Org/SocialShareButton/ci.yml?branch=main&label=tests)](https://github.com/AOSSIE-Org/SocialShareButton/actions/workflows/ci.yml)
[![OpenSSF Scorecard](https://img.shields.io/ossf-scorecard/github.com/AOSSIE-Org/SocialShareButton?label=openssf%20scorecard)](https://scorecard.dev/viewer/?uri=github.com/AOSSIE-Org/SocialShareButton)
[![Contributors](https://img.shields.io/github/contributors/AOSSIE-Org/SocialShareButton?color=2f5fd0)](https://github.com/AOSSIE-Org/SocialShareButton/graphs/contributors)
[![Last commit](https://img.shields.io/github/last-commit/AOSSIE-Org/SocialShareButton/main?color=2f5fd0)](https://github.com/AOSSIE-Org/SocialShareButton/commits/main)
[![Pull requests: welcome](https://img.shields.io/badge/pull_requests-welcome-2f5fd0)](CONTRIBUTING.md)

[![Website performance](badges/lighthouse-performance.svg)](https://github.com/AOSSIE-Org/SocialShareButton/actions/workflows/seo-audit.yml)
[![Website accessibility](badges/lighthouse-accessibility.svg)](https://github.com/AOSSIE-Org/SocialShareButton/actions/workflows/seo-audit.yml)
[![Website best practices](badges/lighthouse-best-practices.svg)](https://github.com/AOSSIE-Org/SocialShareButton/actions/workflows/seo-audit.yml)
[![Website SEO](badges/lighthouse-seo.svg)](https://github.com/AOSSIE-Org/SocialShareButton/actions/workflows/seo-audit.yml)

[What you get](#what-you-get) · [Quick start](#quick-start) · [Frameworks](#framework-guides) · [npm](#install-from-npm) · [Configuration](#configuration) · [Analytics](#analytics) · [Privacy](#privacy) · [Questions](#good-to-know)

</div>

Your visitors click **Share**, pick where to post, or copy the link. You don't need an account, an API key or a server, and it works with React, Next.js, Preact, Qwik, Vue, Angular and plain HTML.

<div align="center">
<img src="public/readme/hero.webp" alt="A green Share button, and the share dialog it opens on two websites. On a travel journal, the light dialog shows the page's picture, description and link, with buttons for X, LinkedIn, Telegram, email and WhatsApp, and a Copy link button. On a phone, the dark dialog shows part of a chat answer, and its copy button says Copied!" width="860">
<br>
<sub>The <a href="#show-a-preview">preview dialog</a>, in light on a website and in dark on a phone. Turn it on with <code>modalStyle: "preview"</code>.</sub>
</div>

## What you get

<table>
<tr>
<td width="50%" valign="top"><b>Nothing else to load</b><br>Plain JavaScript and CSS with no dependencies, about 21 KB gzipped from the CDN.</td>
<td width="50%" valign="top"><b>Nine ways to share</b><br>WhatsApp, Facebook, X, LinkedIn, Telegram, Reddit, Pinterest, Discord and email. A QR code is optional.</td>
</tr>
<tr>
<td width="50%" valign="top"><b>Always the right page</b><br>It shares the page your visitor is on, and keeps up when a single-page app changes route.</td>
<td width="50%" valign="top"><b>Looks like your site</b><br>Choose a light or dark theme, one of four button styles, and your own colors.</td>
</tr>
<tr>
<td width="50%" valign="top"><b>Speaks your language</b><br>Translate the text of the button and the dialog. English is the default.</td>
<td width="50%" valign="top"><b>Private by design</b><br>It never collects or sends data. You decide whether to connect your own analytics.</td>
</tr>
</table>

## Quick start

Paste this where you want the button to appear:

```html
<link
  rel="stylesheet"
  href="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.css"
/>
<script src="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.js"></script>

<div id="share-button"></div>
<script>
  new SocialShareButton({
    container: "#share-button",
    buttonStyle: "primary",
  });
</script>
```

You can also skip the second script. Any element with `data-social-share` becomes a share button, including elements added to the page later:

```html
<div data-social-share data-button-style="primary" data-platforms="whatsapp,linkedin,email"></div>
```

**More ways to start:** [try it in your browser](https://social-share-button.aossie.org), [watch the tutorial](https://youtu.be/cLJaT-8rEvQ), or give your AI coding agent [this prompt](.github/copilot/integrate-social-share-button.prompt.md) and let it add the button for you.

## Framework guides

Every framework follows the same three steps: load the CSS and JS once, put `<div id="share-button"></div>` in a component that is on every page, such as your header, and create the button when that component mounts.

<details>
<summary><b>Create React App</b></summary>

**Step 1.** Add CDN to `public/index.html`

```html
<head>
  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.css"
  />
</head>
<body>
  <div id="root"></div>
  <script src="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.js"></script>
</body>
```

**Step 2.** Add to your layout or header component

Open an **existing** component that renders on every page — typically `src/components/Header.jsx`, `src/layouts/MainLayout.jsx`, or your root `App.jsx`. Add the snippet below to that component so the share button is consistently available across your app.

```jsx
import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom"; // omit if not using React Router

// Replace 'Header' with the name of the component where you want the
// share button to appear — e.g. Navbar, MainLayout, App, etc.
function Header() {
  const shareButtonRef = useRef(null);
  const initRef = useRef(false);
  const { pathname } = useLocation(); // omit if not using React Router

  useEffect(() => {
    if (initRef.current || !window.SocialShareButton) return;

    shareButtonRef.current = new window.SocialShareButton({
      container: "#share-button",
    });
    initRef.current = true;

    return () => {
      if (shareButtonRef.current?.destroy) {
        shareButtonRef.current.destroy();
      }
      initRef.current = false;
    };
  }, []);

  // Keep the share URL and title in sync with the current route
  useEffect(() => {
    if (shareButtonRef.current) {
      shareButtonRef.current.updateOptions({
        url: window.location.href,
        title: document.title,
      });
    }
  }, [pathname]); // re-runs on every client-side route change

  return (
    <header>
      <div id="share-button"></div>
    </header>
  );
}
```

</details>

<details>
<summary><b>Next.js (App Router)</b></summary>

**Step 1.** Add CDN to `app/layout.tsx`

```tsx
import Script from "next/script";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.css"
        />
      </head>
      <body>
        {children}
        <Script
          src="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.js"
          strategy="beforeInteractive"
        />
      </body>
    </html>
  );
}
```

**Step 2.** Add to a Client Component (Header, Navbar, or similar)

Because `SocialShareButton` manipulates the DOM, it must run inside a **Client Component** (note the `"use client"` directive at the top). Add the snippet below to an existing component such as `app/components/Header.tsx` or `app/components/Navbar.tsx` — any component already included in your layout.

```tsx
"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

// Replace 'Header' with the name of the component where you want the
// share button to appear — e.g. Navbar, MainLayout, App, etc.
export default function Header() {
  const shareButtonRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const initRef = useRef(false);
  const pathname = usePathname();

  useEffect(() => {
    const initButton = () => {
      if (initRef.current || !window.SocialShareButton || !containerRef.current) return;

      shareButtonRef.current = new window.SocialShareButton({
        container: "#share-button",
      });
      initRef.current = true;
    };

    if (window.SocialShareButton) {
      initButton();
    } else {
      const checkInterval = setInterval(() => {
        if (window.SocialShareButton) {
          clearInterval(checkInterval);
          initButton();
        }
      }, 100);

      return () => {
        clearInterval(checkInterval);
        if (shareButtonRef.current?.destroy) {
          shareButtonRef.current.destroy();
        }
        initRef.current = false;
      };
    }

    return () => {
      if (shareButtonRef.current?.destroy) {
        shareButtonRef.current.destroy();
      }
      initRef.current = false;
    };
  }, []);

  // Keep the share URL and title in sync with the current route
  useEffect(() => {
    if (shareButtonRef.current) {
      shareButtonRef.current.updateOptions({
        url: window.location.href,
        title: document.title,
      });
    }
  }, [pathname]); // re-runs on every client-side navigation

  return (
    <header>
      <div id="share-button" ref={containerRef}></div>
    </header>
  );
}

declare global {
  interface Window {
    SocialShareButton: any;
  }
}
```

</details>

<details>
<summary><b>Next.js (Pages Router)</b></summary>

**Step 1.** Add CDN to `pages/_document.tsx`

```tsx
import { Html, Head, Main, NextScript } from "next/document";

export default function Document() {
  return (
    <Html>
      <Head>
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.css"
        />
      </Head>
      <body>
        <Main />
        <NextScript />
        <script src="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.js"></script>
      </body>
    </Html>
  );
}
```

**Step 2.** Add to your Header, Navbar, or shared layout component

Open an existing component that is rendered on every page — typically `components/Header.tsx`, `components/Navbar.tsx`, or `components/Layout.tsx`. Since `_document.tsx` loads the script globally, the button is ready to initialize in any of these components.

```tsx
import { useEffect, useRef } from "react";
import { useRouter } from "next/router";

// Replace 'Header' with the name of the component where you want the
// share button to appear — e.g. Navbar, MainLayout, App, etc.
export default function Header() {
  const shareButtonRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const initRef = useRef(false);
  const { pathname } = useRouter();

  useEffect(() => {
    const initButton = () => {
      if (initRef.current || !window.SocialShareButton || !containerRef.current) return;

      shareButtonRef.current = new window.SocialShareButton({
        container: "#share-button",
      });
      initRef.current = true;
    };

    if (window.SocialShareButton) {
      initButton();
    } else {
      const checkInterval = setInterval(() => {
        if (window.SocialShareButton) {
          clearInterval(checkInterval);
          initButton();
        }
      }, 100);

      return () => {
        clearInterval(checkInterval);
        if (shareButtonRef.current?.destroy) {
          shareButtonRef.current.destroy();
        }
        initRef.current = false;
      };
    }

    return () => {
      if (shareButtonRef.current?.destroy) {
        shareButtonRef.current.destroy();
      }
      initRef.current = false;
    };
  }, []);

  // Keep the share URL and title in sync with the current route
  useEffect(() => {
    if (shareButtonRef.current) {
      shareButtonRef.current.updateOptions({
        url: window.location.href,
        title: document.title,
      });
    }
  }, [pathname]); // re-runs on every client-side navigation

  return (
    <header>
      <div id="share-button" ref={containerRef}></div>
    </header>
  );
}

declare global {
  interface Window {
    SocialShareButton: any;
  }
}
```

</details>

<details>
<summary><b>Vite, Vue and Angular</b></summary>

**Step 1.** Add CDN to `index.html`

```html
<head>
  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.css"
  />
</head>
<body>
  <div id="app"></div>
  <script src="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.js"></script>
</body>
```

**Step 2.** Add a container element and initialize in your component

Open your root or layout component (e.g., `App.vue`, `app.component.html`, or `App.jsx`). Add a container `<div>` where you want the button to appear, then initialize the button after the DOM is ready:

```javascript
// Add <div id="share-button"></div> to your component's template/HTML first,
// then initialize once the DOM is ready (e.g., in mounted(), ngAfterViewInit(), or useEffect()):
new window.SocialShareButton({
  container: "#share-button",
});
```

</details>

<details>
<summary><b>Preact</b></summary>

**Step 1.** Add CDN to `index.html`

```html
<head>
  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.css"
  />
</head>
<body>
  <div id="app"></div>
  <script src="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button.js"></script>
</body>
```

**Step 2.** Add to a layout or header component

Open an **existing** component that renders on every page — typically `src/components/Header.jsx`, `src/components/Navbar.jsx`, or your root `App.jsx`. Add the snippet below to that component so the share button is consistently available across your app.

```jsx
import { useEffect, useRef } from "preact/hooks";

// Replace 'Header' with the name of the component where you want the
// share button to appear — e.g. Navbar, MainLayout, App, etc.
export default function Header() {
  const shareButtonRef = useRef(null);
  const containerRef = useRef(null);
  const initRef = useRef(false);

  useEffect(() => {
    if (initRef.current || !window.SocialShareButton || !containerRef.current) return;

    shareButtonRef.current = new window.SocialShareButton({
      container: "#share-button",
    });
    initRef.current = true;

    return () => {
      if (shareButtonRef.current?.destroy) {
        shareButtonRef.current.destroy();
      }
      initRef.current = false;
    };
  }, []);

  return (
    <header>
      <div id="share-button" ref={containerRef}></div>
    </header>
  );
}
```

</details>

## Install from npm

```bash
npm install @aossie-org/social-share-button
```

```js
import SocialShareButton from "@aossie-org/social-share-button";
import "@aossie-org/social-share-button/css";

new SocialShareButton({ container: "#share-button" });
```

The package has an entry point for each part. These need version 1.2.0 or later:

| Import                                      | What it is                                              |
| ------------------------------------------- | ------------------------------------------------------- |
| `@aossie-org/social-share-button`           | The library                                             |
| `@aossie-org/social-share-button/css`       | The styles                                              |
| `@aossie-org/social-share-button/react`     | React component                                         |
| `@aossie-org/social-share-button/preact`    | Preact component                                        |
| `@aossie-org/social-share-button/qwik`      | Qwik component, a named export: `{ SocialShareButton }` |
| `@aossie-org/social-share-button/qr`        | [QR code](#qr-code) button                              |
| `@aossie-org/social-share-button/analytics` | [Analytics](#analytics) adapters                        |

TypeScript types are included in versions after 1.2.0, so your editor suggests the options and reports misspelled ones. The names are exported too:

```ts
import SocialShareButton, { type SocialShareButtonOptions } from "@aossie-org/social-share-button";
```

### React component

Import the library before the component, which uses it:

```jsx
import "@aossie-org/social-share-button";
import "@aossie-org/social-share-button/css";
import SocialShareButton from "@aossie-org/social-share-button/react";

export default function App() {
  return <SocialShareButton buttonStyle="primary" platforms={["twitter", "linkedin"]} />;
}
```

The framework components are published as JSX and TSX source. In a React app, Vite compiles it for you. If your bundler doesn't compile JSX inside `node_modules`, copy the file from [`src/`](src/) into your project.

### shadcn/ui

In a project that uses [shadcn/ui](https://ui.shadcn.com), one command adds a `ShareButton` and installs the library:

```bash
npx shadcn@latest add AOSSIE-Org/SocialShareButton/share-button
```

```tsx
import { ShareButton } from "@/components/share-button";

export default function Page() {
  return <ShareButton variant="outline" share={{ platforms: ["whatsapp", "linkedin", "email"] }} />;
}
```

It uses your project's own `Button`, so it takes the same props, such as `variant` and `size`. The dialog follows your light or dark theme. Without `share`, it shares the current page.

## Configuration

`container` is the only option you have to set.

```js
new SocialShareButton({
  container: "#share-button",
  url: "https://example.com/launch",
  title: "We just launched",
  description: "See what we have been building.",
  hashtags: ["launch", "opensource"],
  platforms: ["whatsapp", "twitter", "linkedin", "email"],
  theme: "light",
});
```

### What gets shared

| Option        | Type             | Default                  | Description                                       |
| ------------- | ---------------- | ------------------------ | ------------------------------------------------- |
| `url`         | string           | The current page's URL   | Link to share                                     |
| `title`       | string           | The current page's title | Headline                                          |
| `description` | string           | `""`                     | Text after the headline                           |
| `hashtags`    | array            | `[]`                     | Hashtags without the `#`                          |
| `via`         | string           | `""`                     | Your X username, without the `@`                  |
| `message`     | string or object | `""`                     | [Your own share text](#write-your-own-share-text) |
| `platforms`   | array            | All but email and QR     | Which platforms to show, in any order             |

Platforms are `whatsapp`, `facebook`, `twitter`, `linkedin`, `telegram`, `reddit`, `pinterest`, `discord`, `email` and `qrcode`. The last one needs the [QR code extension](#qr-code).

<details>
<summary><b>What each platform receives</b></summary>
<br>

| Platform  | What is sent                                                                    |
| --------- | ------------------------------------------------------------------------------- |
| WhatsApp  | Title, description, hashtags and link                                           |
| Facebook  | Link, with the title, description and hashtags as a quote Facebook may not show |
| X         | Title, description, hashtags, link and `via`                                    |
| LinkedIn  | Link only. LinkedIn builds the preview from your page's Open Graph tags         |
| Telegram  | Title, description, hashtags and link                                           |
| Reddit    | Link, with the title and description as the post title                          |
| Pinterest | Link, with the title and description as the pin's description                   |
| Discord   | Nothing. The link is copied, and Discord opens so your visitor can paste it     |
| Email     | Title as the subject. Title, description and link                               |

Facebook builds the link preview from your page's [Open Graph tags](https://developers.facebook.com/documentation/sharing/webmasters), so set them to control what people see.

</details>

#### Write your own share text

By default, a share contains your title, description and hashtags. Set `message` to replace them with your own words. The link is always added.

```js
new SocialShareButton({
  container: "#share-button",
  message: "I thought you might like this:",
});
```

To write a different text for each platform, pass an object. Platforms you leave out keep the default text.

```js
new SocialShareButton({
  container: "#share-button",
  message: {
    twitter: "We just launched! #opensource",
    email: "Hi,\n\nI thought you might like this:",
  },
});
```

On Reddit, the message becomes the title of the post. LinkedIn and Discord take only the link, so `message` has no effect there.

### How it looks

<div align="center">
<img src="public/readme/button-styles.png" alt="The button styles default, primary, compact and icon-only, and a button in a custom green." width="760">
</div>

> The `default`, `compact` and `icon-only` styles have white text on a see-through background, so they suit dark pages. On a light page, use `primary` or set `buttonColor`.

<div align="center">
<img src="public/readme/share-dialog.png" alt="The share dialog in the light theme and the dark theme. Each has buttons for WhatsApp, Facebook, X, LinkedIn and Telegram, the page link, and a Copy button." width="860">
<br>
<sub>The default dialog in its light and dark themes.</sub>
</div>

| Option             | Type    | Default     | Description                                                     |
| ------------------ | ------- | ----------- | --------------------------------------------------------------- |
| `buttonStyle`      | string  | `"default"` | `default`, `primary`, `compact` or `icon-only`                  |
| `buttonText`       | string  | `"Share"`   | Text on the button                                              |
| `buttonColor`      | string  | `""`        | Background color, such as `"#16a34a"`                           |
| `buttonHoverColor` | string  | `""`        | Background color on hover                                       |
| `customClass`      | string  | `""`        | Extra CSS class for the button                                  |
| `theme`            | string  | `"dark"`    | Theme of the share dialog: `dark` or `light`                    |
| `modalPosition`    | string  | `"center"`  | Where the dialog opens: `center` or `bottom`                    |
| `modalStyle`       | string  | `"default"` | Design of the dialog: `default` or [`preview`](#show-a-preview) |
| `preview`          | object  | `{}`        | [What the preview shows](#show-a-preview)                       |
| `labels`           | object  | English     | [Translated text](#translate-it)                                |
| `showButton`       | boolean | `true`      | Set to `false` to [use your own button](#use-your-own-button)   |

For full control, add a class and style it yourself:

```css
/* customClass: "my-share" */
.social-share-btn.my-share {
  background: linear-gradient(135deg, #16a34a, #15803d);
}
```

### Show a preview

<div align="center">
<img src="public/readme/preview-dialog.png" alt="The preview dialog twice. In the light theme it shows a page's image and description. In the dark theme it shows part of a chat answer, fading out at the bottom. Below each are the link, round platform buttons and a Copy link button." width="860">
</div>

Let visitors see what they are about to share:

```js
new SocialShareButton({
  container: "#share-button",
  modalStyle: "preview",
});
```

The dialog shows the page's title, its description and its [Open Graph](https://ogp.me) image. If `url` points to another page, pass its `title` too; otherwise the heading is this page's title. The dialog then has no description or image unless you pass them, because this page's would be the wrong ones.

To share part of a page, such as one answer in a chat app, choose what the preview shows:

```js
new SocialShareButton({
  container: "#share-answer",
  modalStyle: "preview",
  url: "https://example.com/share/42",
  title: "Trip ideas for Kyoto",
  preview: { element: "#answer-42" },
});
```

| Key in `preview` | Type              | What it shows                                                                       |
| ---------------- | ----------------- | ----------------------------------------------------------------------------------- |
| `element`        | string or Element | A copy of an element on your page, made each time the dialog opens                  |
| `text`           | string            | Plain text, used if there is no `element`                                           |
| `image`          | string            | The address of an image to show at the top. Set it to `""` to hide the page's image |

With `data-social-share`, use the attributes `data-modal-style="preview"`, `data-preview-element`, `data-preview-text` and `data-preview-image`.

To match your brand, override the dialog's colors after the library's stylesheet:

```css
.social-share-modal-preview.dark {
  --ssb-surface: #14122b; /* dialog */
  --ssb-card: #0c0a1d; /* preview */
  --ssb-control: #2b2752; /* round buttons */
  --ssb-action: #a78bfa; /* Copy link button */
  --ssb-action-text: #0c0a1d;
}
```

### Translate it

Pass `buttonText` and any `labels` you want to change. The rest stay in English.

```js
new SocialShareButton({
  container: "#share-button",
  buttonText: "शेयर करें",
  labels: {
    share: "शेयर करें", // dialog title (default "Share")
    close: "बंद करें", // close button, for screen readers (default "Close")
    copy: "कॉपी करें", // copy button (default "Copy", or "Copy link" in the preview dialog)
    copied: "कॉपी हो गया!", // after copying (default "Copied!")
    copyFailed: "विफल", // if copying fails (default "Failed")
    urlLabel: "शेयर करने का URL", // link field, for screen readers (default "URL to share")
    linkTitle: "यह लिंक शेयर करें", // above the link in the preview dialog (default "Share this link")
    qrcode: "क्यूआर कोड", // QR platform (default "QR Code")
    qrScanTitle: "क्यूआर कोड स्कैन करें", // QR panel title (default "Scan QR Code")
    qrDownload: "क्यूआर डाउनलोड करें", // QR download button (default "Download QR")
  },
});
```

### Control it from code

| Option    | Type     | Called when                                         |
| --------- | -------- | --------------------------------------------------- |
| `onShare` | function | A visitor picks a platform: `(platform, url) => {}` |
| `onCopy`  | function | A visitor copies the link: `(url) => {}`            |

| Method                   | What it does                                                                                                                                      |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `openModal()`            | Opens the share dialog                                                                                                                            |
| `closeModal()`           | Closes it                                                                                                                                         |
| `updateOptions(options)` | Changes options such as `url` and `title`. To change `theme`, `buttonStyle`, `modalStyle` or `platforms`, destroy the button and create a new one |
| `destroy()`              | Removes the button, the dialog and their event listeners                                                                                          |
| `share(platform)`        | Shares on one platform, such as `"whatsapp"`, without opening the dialog. For `"qrcode"`, open the dialog first: the code appears inside it       |
| `copyLink()`             | Copies the link. The button needs a `container`                                                                                                   |
| `getShareURL(platform)`  | Returns the address that `share()` opens, such as `https://wa.me/?text=…`. For Discord, this is its home page. For `"qrcode"`, it is `""`         |

If the page changes during a clipboard write, `onCopy` and the copy event report the original URL. If the write fails after navigation, the button skips the fallback so it cannot copy the new URL. A thrown `onCopy` error does not retry the copy.

Call `share()` and `copyLink()` when the visitor clicks something. Otherwise, browsers may block the new window or the copy.

Two more belong to the class, not to one button:

| Member                                  | What it does                                                                                                                                                                               |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `SocialShareButton.instances`           | A `Set` of every button on the page, including those made with `data-social-share`                                                                                                         |
| `SocialShareButton.updateCurrentPage()` | Updates the `url` and `title` of every button to the current page, except those you set yourself. This happens by itself when the route changes. Call it if the page's title changes later |

#### Use your own button

```js
const share = new SocialShareButton({ container: "#share-button", showButton: false });

document.querySelector("#my-button").addEventListener("click", () => share.openModal());

// Or skip the dialog and share on one platform
document
  .querySelector("#my-whatsapp-button")
  .addEventListener("click", () => share.share("whatsapp"));
```

## QR code

The QR code button lets people open the page on their phone. It is an optional extension that you load after the library:

```html
<script src="https://cdn.jsdelivr.net/gh/AOSSIE-Org/SocialShareButton@v1.2.0/src/social-share-button-qr.js"></script>
<script>
  new SocialShareButton({
    container: "#share-button",
    platforms: ["whatsapp", "linkedin", "qrcode"],
  });
</script>
```

With npm, import `@aossie-org/social-share-button/qr` after the library.

The extension loads [`qrcode-generator`](https://www.npmjs.com/package/qrcode-generator) from jsDelivr the first time someone clicks the button. If your Content Security Policy blocks that, host `qrcode.min.js` yourself and load it before the extension.

## Analytics

The library sends nothing anywhere. It tells your page what happened, and you decide what to do with it. Adapters are included for Google Analytics 4, Google Tag Manager, Mixpanel, Segment, Plausible and PostHog, and use the analytics script already on your page:

```js
import SocialShareButton from "@aossie-org/social-share-button";
import { PlausibleAdapter } from "@aossie-org/social-share-button/analytics";

new SocialShareButton({
  container: "#share-button",
  analyticsPlugins: [new PlausibleAdapter()],
});
```

In Google Tag Manager, trigger on an event such as `social_share_click`, and read the values with Data Layer Variables such as `social_share.platform`.

For anything else, listen for the event:

```js
document.addEventListener("social-share", (event) => {
  console.log(event.detail.eventName, event.detail.platform);
});
```

<details>
<summary><b>Analytics options and events</b></summary>
<br>

| Option             | Type     | Default | Description                                   |
| ------------------ | -------- | ------- | --------------------------------------------- |
| `analytics`        | boolean  | `true`  | Set to `false` to turn off all events         |
| `onAnalytics`      | function | `null`  | Called with every event: `(payload) => {}`    |
| `analyticsPlugins` | array    | `[]`    | Adapters, each with a `track(payload)` method |
| `componentId`      | string   | `null`  | Name that tells several buttons apart         |
| `debug`            | boolean  | `false` | Logs every event to the browser console       |

| Event                      | When                           |
| -------------------------- | ------------------------------ |
| `social_share_popup_open`  | The dialog opens               |
| `social_share_popup_close` | The dialog closes              |
| `social_share_click`       | A visitor picks a platform     |
| `social_share_success`     | The platform's page was opened |
| `social_share_copy`        | The link is copied             |
| `social_share_error`       | Sharing or copying fails       |

</details>

## Privacy

There are no cookies, trackers or accounts. When a visitor picks a platform, their browser opens that platform's share page with your link and text. [PRIVACY.md](PRIVACY.md) has the details, and [SECURITY.md](SECURITY.md) explains how to report a vulnerability privately.

## Good to know

<details>
<summary><b>The button doesn't appear</b></summary>
<br>

- Check that the element in `container` exists before you create the button.
- On a light page, the `default` style is hard to see. Use `buttonStyle: "primary"`.
- In a framework, create the button after the component mounts, as the [framework guides](#framework-guides) show.

</details>

<details>
<summary><b>"SocialShareButton is not a constructor" or "is not defined"</b></summary>
<br>

The script hasn't loaded yet. Put it before the code that uses it, or wait for `window.SocialShareButton`, as the Next.js guides do.

</details>

<details>
<summary><b>The dialog has no styling</b></summary>
<br>

The stylesheet is missing. Check that the `<link>` tag is in your page, or that you import the CSS from npm.

</details>

<details>
<summary><b>The button shares the wrong page in a single-page app</b></summary>
<br>

If you set `url` or `title`, the library keeps your values when the route changes. Leave them out to follow the current page, or call `updateOptions({ url, title })` after each route change. To follow the page again later, call `updateOptions({ url: undefined, title: undefined })`.

</details>

<details>
<summary><b>Can I have more than one button on a page?</b></summary>
<br>

Yes. Give each one its own container. Creating a second button in the same container returns the first one.

</details>

## Contributing

Contributions are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

MIT License. See [LICENSE](LICENSE) and [COPYRIGHT.md](COPYRIGHT.md).

<div align="center">
<br>
<a href="https://github.com/AOSSIE-Org/SocialShareButton/graphs/contributors"><img src="https://contrib.rocks/image?repo=AOSSIE-Org/SocialShareButton" alt="Contributors to Social Share Button"></a>
<br><br>
<sub>Made by the open-source community at <a href="https://aossie.org">AOSSIE</a>.</sub>
<br>
<sub><a href="https://discord.gg/hjUhu33uAn">Discord</a> · <a href="https://x.com/aossie_org">X</a> · <a href="https://www.linkedin.com/company/aossie/">LinkedIn</a> · <a href="https://www.youtube.com/@AOSSIE-Org">YouTube</a> · <a href="#readme-top">Back to top</a></sub>
</div>
