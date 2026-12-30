# Deployment

Only maintainers release. Contributors should not change `VERSION` or the `version` field in `package.json`.

| Target                                                               | Source                    | How it is deployed                                        |
| -------------------------------------------------------------------- | ------------------------- | --------------------------------------------------------- |
| [Website](https://social-share-button.aossie.org)                    | `landing-page/`           | `nextjs.yml` deploys every push to `main` to GitHub Pages |
| jsDelivr CDN                                                         | `src/` at a Git tag       | Available once the release tag exists                     |
| [npm](https://www.npmjs.com/package/@aossie-org/social-share-button) | `files` in `package.json` | `version-release.yml` stages it; a maintainer approves it |

The website always runs the library code from the current commit, but its install snippets point to the CDN version in `package.json`.

## Releasing a version

1. Choose the version using [semantic versioning](https://semver.org). Existing CDN and npm users must not break in a minor or patch release.
2. In one PR, update every place that holds the version:
   - `VERSION`, as `X.Y.Z` with no `v`
   - `version` in `package.json`. The workflow corrects this only for npm, and the website reads it from the repository.
   - `@version` in `src/social-share-button.js`
   - The `@vX.Y.Z` CDN links in `README.md`, `index.html` and `.github/copilot/integrate-social-share-button.prompt.md`
   - `landing-page/public/llms.txt`, by running `npm run sync-library` in `landing-page/`
3. Run the checks in [testing.md](testing.md), and check the package contents with `npm pack --dry-run`.
4. Optional: write release notes in a draft GitHub release with `vX.Y.Z` in its name. Without a draft, GitHub generates the notes from the merged PRs.
5. Merge the PR. The change to `VERSION` starts `version-release.yml`, which:
   - checks that the person who merged has write access
   - runs the library tests
   - creates the tag `vX.Y.Z` and publishes the GitHub release
   - uploads the package to npm's staging area
6. Approve the staged package on npmjs.com, or with npm 11.15.0 or later:

   ```bash
   npm stage list @aossie-org/social-share-button
   npm stage approve <stage-id>
   ```

   Approval needs publish access to the package and two-factor authentication. **Until someone approves it, npm users do not get the release.** See npm's [staged publishing guide](https://docs.npmjs.com/staged-publishing).

7. Check that `npm view @aossie-org/social-share-button version` shows the new version, and that the CDN links open.

## If something goes wrong

- **The workflow fails before tagging:** fix the cause and re-run it.
- **"Tag already exists but points to a different commit":** that version was already released. Choose the next version; do not move the tag, because CDN users rely on it.
- **A bad version is live:** release a fixed patch version. Also deprecate the bad one with `npm deprecate`.
- **The website deployment fails:** the previous version stays online. Fix the build and push again, or re-run `nextjs.yml`.

## Template-sync PRs

`template-sync.yml` opens PRs that copy files from the AOSSIE template, and these can include `VERSION`. Restore this repository's `VERSION` before merging one, or the merge starts a release with the template's version.
