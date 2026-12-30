# CI Workflows

All workflows are in [.github/workflows/](../../.github/workflows/).

## Checks on pull requests

| Workflow                       | What it checks                                                         | Reproduce locally                                                                      |
| ------------------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `ci.yml`, job `library`        | Library tests with 90% coverage, and TypeScript types                  | `pnpm install --frozen-lockfile && pnpm test:coverage && pnpm test:types`              |
| `ci.yml`, job `build`          | Website lint, tests with 90% coverage, and build                       | In `landing-page/`: `npm ci && npm run lint && npm run test:coverage && npm run build` |
| `nextjs.yml`                   | Website build; it deploys only from `main`                             | In `landing-page/`: `npm run build`                                                    |
| `seo-audit.yml`                | Broken links, Lighthouse scores, canonical tag, single `<h1>`, JSON-LD | In `landing-page/`: `npm run build && npx serve -s out`                                |
| `dependency-review-action.yml` | License and known vulnerabilities of new dependencies                  | Compare the package's license with the list in the workflow                            |

`sync-pr-labels.yml` and `label-merge-conflicts.yml` only add labels and comments. For a PR, they start after `pr-event.yml` completes and run the version on `main`, so changes to them take effect only after the merge. `label-merge-conflicts.yml` also runs on every push, with the version of the pushed commit.

## Other automation

| Workflow                             | Runs on                            | Purpose                                                                                              |
| ------------------------------------ | ---------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `version-release.yml`                | A change to `VERSION` on `main`    | Tags, releases and stages the npm package. See [deployment.md](deployment.md)                        |
| `release-drafter.yml`                | Pushes to `main`                   | Adds the merged PRs to the draft of the next release. PRs that change its files get a dry run        |
| `seo-audit.yml`, job `update-badges` | `main`, after the audit passes     | Commits the new Lighthouse scores to `badges/`. Pushes to `main` audit the live site, not the commit |
| `scorecard.yml`                      | Weekly, and pushes to `main`       | OpenSSF supply-chain analysis                                                                        |
| `stale.yml`                          | Daily                              | Reminds authors of inactive PRs, then closes the PRs. Issues are left alone                          |
| `template-sync.yml`                  | Monthly                            | Syncs nothing for now, because `.templatesyncignore` excludes every file                             |
| `setup-labels.yml`                   | Manually, or when the file changes | Creates the repository's labels                                                                      |

## Finding the cause of a failure

```bash
gh pr checks <pr-number> --repo AOSSIE-Org/SocialShareButton
gh run view <run-id> --repo AOSSIE-Org/SocialShareButton --log-failed
```

| Symptom                                         | Likely cause and fix                                                                                            |
| ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `ERR_PNPM_OUTDATED_LOCKFILE`                    | `package.json` changed without `pnpm-lock.yaml`. Run `pnpm install` and commit the lockfile                     |
| `npm ci` reports that the files are not in sync | The same problem in `landing-page/`. Run `npm install` there and commit `package-lock.json`                     |
| Coverage is below 90%                           | New code has no tests. Add tests; do not add exclusions                                                         |
| The message-catalog test fails                  | A key, argument or tag differs between `en.json` and `hi.json`                                                  |
| The link check fails                            | Open the reported URL. If an external site is down, re-run the job and mention it in the PR                     |
| Lighthouse fails                                | A score is below the limit in [.lighthouserc.json](../../.lighthouserc.json). Open the report linked in the log |
| `update-badges` fails at `git push`             | `main` moved during the job: re-run it. If `main` is now protected, let GitHub Actions bypass the rule          |
| Dependency review fails                         | The license is not on the allowed list, or the package has a known vulnerability. Choose another package        |
| The PR is labeled as having merge conflicts     | Rebase on `upstream/main`, resolve the conflicts and push with `--force-with-lease`                             |

Fix the cause instead of lowering a threshold or skipping a check. If a check is wrong, raise it with a maintainer.

## Changing a workflow

- Pin third-party actions to a full commit SHA, with the version in a comment.
- Give each job only the permissions it needs.
- Do not use `pull_request_target`: GitHub blocks it in public repositories, and the run ends as a startup failure. To write to a PR, listen to `pr-event.yml` through `workflow_run`, as `sync-pr-labels.yml` does.
- Never check out or run PR code in a `workflow_run` workflow. It runs with write access to this repository.
