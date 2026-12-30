# Setup

## Requirements

- Git
- Node.js 22.22.2 or a later 22.x release. CI uses Node 22, and the library's test environment (jsdom) does not support older versions.
- pnpm for the library and npm for the website, matching CI. `corepack enable` installs the pnpm version set in `package.json`.

## Get the code

Fork the repository on GitHub, then:

```bash
git clone https://github.com/YOUR_USERNAME/SocialShareButton.git
cd SocialShareButton
git remote add upstream https://github.com/AOSSIE-Org/SocialShareButton.git
```

## Library

Run these at the repository root:

```bash
pnpm install
pnpm test
```

There is no build step. Open `index.html` in a browser to try the library, and refresh after each change. That page loads only the core JS and CSS, not the wrappers, analytics adapters or QR extension.

## Website

```bash
cd landing-page
npm ci
npm run dev
```

Open <http://localhost:3000>. The library is copied into the site once, when the dev server starts. If you edit `src/` while it is running, run `npm run sync-library`.

## Changing dependencies

- **Library:** run `pnpm add -D <package>` and commit `pnpm-lock.yaml`. CI installs with `--frozen-lockfile` and fails if the lockfile is out of date. Only dev dependencies are allowed.
- **Website:** run `npm install <package>` inside `landing-page/` and commit its `package-lock.json`.

## Windows line endings

If `npm run format:check` lists files you did not change, Git probably checked them out with CRLF line endings. Check with:

```bash
git ls-files --eol src/social-share-button.js
```

`w/crlf` confirms it. The simplest fix is a fresh clone with LF line endings:

```bash
git clone -c core.autocrlf=false -c core.eol=lf https://github.com/YOUR_USERNAME/SocialShareButton.git
```
