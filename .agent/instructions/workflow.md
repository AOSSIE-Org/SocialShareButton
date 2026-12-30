# Contribution Workflow

This is the path from issue to merged PR in this repository. The organization-wide rules are in [AOSSIE's contribution guidelines](https://github.com/AOSSIE-Org/Info/blob/main/CONTRIBUTING.md), and the project-specific ones are in [CONTRIBUTING.md](../../CONTRIBUTING.md).

## 1. Agree on the change

- Join the [AOSSIE Discord](https://discord.gg/hjUhu33uAn) and use the [project channel](https://discord.com/channels/1022871757289422898/1479012884209078365).
- Search the open issues **and** open PRs. Several bugs already have a PR; reviewing it helps more than opening a second one.
- Small fixes can go straight to a PR. For anything larger, comment on the issue and wait to be assigned. Unrelated PRs may be closed.
- One contributor per issue, unless stated otherwise. Inactive issues may be reassigned.
- Report security problems privately, as described in [SECURITY.md](../../SECURITY.md).

## 2. Create a branch

```bash
git fetch upstream
git switch -c fix/short-description upstream/main
```

## 3. Make the change

- **Bug:** reproduce it first, ideally as a failing test. Then fix the cause.
- **Feature:** use [code-mapping.md](../core/code-mapping.md) to find every file that has to change.
- Read [edge-cases.md](../core/edge-cases.md) before you edit `src/`.
- Make one focused change. Leave out unrelated formatting and refactoring.

## 4. Check it

Run the checks in [testing.md](testing.md) for each part you changed, including the manual check. Format only your own files:

```bash
pnpm prettier --write path/to/changed-file.js
```

## 5. Open the PR

- Use [conventional commits](https://www.conventionalcommits.org/), such as `fix: keep page scroll locked until the last modal closes`. `git commit -s` signs off under the [DCO](../../DCO.md).
- Use the same format for the PR title. It appears in the release notes, and `feat:` or `feat!:` decides the next version.
- Rebase on `upstream/main`, then push to your fork.
- Fill in the whole PR template. Write `Fixes #123` with a real issue number; without one, the PR is labeled `no-issue-linked`.
- Under "Additional Notes", say which AI tools you used, for what, and how you checked the result. The AOSSIE guidelines require this.
- Add screenshots or a recording for visual changes.

## 6. Get it merged

- Fix failing checks with the help of [ci-cd.md](ci-cd.md).
- Address each CodeRabbit comment, or reply with why it does not apply, before you ask a maintainer for a review.
- Post the PR in the project channel. The [maintainers](../../MAINTAINERS.md) follow Discord more closely than GitHub notifications. If nobody has reviewed it after 1–2 weeks, politely follow up there.
- A PR with no activity for 14 days gets a reminder and the `Stale` label, and it is closed 7 days later. A push or a comment resets this. Drafts and PRs with the `Keep Open` label are never closed.
