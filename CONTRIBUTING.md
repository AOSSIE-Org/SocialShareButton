# Contributing

This project follows **[AOSSIE's contribution guidelines](https://github.com/AOSSIE-Org/Info/blob/main/CONTRIBUTING.md)**. This page covers what is specific to this repository.

Talk to us on Discord before you open an issue or a pull request. [Join the server](https://discord.gg/hjUhu33uAn) first, then use the [project channel](https://discord.com/channels/1022871757289422898/1479012884209078365). The [maintainers](MAINTAINERS.md) follow it more closely than GitHub notifications.

## Guides

| I want to                             | Guide                                                    |
| ------------------------------------- | -------------------------------------------------------- |
| Set up the library and the website    | [Setup](.agent/instructions/setup.md)                    |
| Take a change from issue to merged PR | [Contribution workflow](.agent/instructions/workflow.md) |
| Write and run tests                   | [Testing](.agent/instructions/testing.md)                |
| Understand how the library works      | [Architecture](.agent/core/architecture.md)              |
| Find every file a change must touch   | [Code mapping](.agent/core/code-mapping.md)              |
| Avoid known pitfalls in `src/`        | [Edge cases](.agent/core/edge-cases.md)                  |
| Work on the website                   | [Website README](landing-page/README.md)                 |
| Fix a failing check                   | [CI/CD](.agent/instructions/ci-cd.md)                    |

AI coding agents should read [AGENTS.md](AGENTS.md) first.

## Project standards

- Keep the library lightweight, with no runtime dependencies.
- Follow the existing code style. The library uses Prettier and the website uses ESLint.
- Do not break existing functionality. Websites load this library from a CDN and npm.
- Update the documentation in the same PR.
- Contributions are made under the [Developer Certificate of Origin](DCO.md). `git commit -s` signs off your commits.

## Testing policy

All new functionality, in both the library and the website, must include tests in the automated test suite.

- **Library:** new options, platforms, events and lifecycle behavior need tests in [`tests/`](tests/).
- **Website:** new pages, components, hooks and logic need tests in [`landing-page/tests/`](landing-page/tests/).
- Use [fast-check](https://fast-check.dev) property tests where the input space is large, such as URLs, titles and combinations of options.

[CI](.github/workflows/ci.yml) runs both suites on every pull request, and fails if a test fails or coverage drops below 90%. CI also checks the library's TypeScript types. Releases run the library suite again before publishing to npm. Styling is not unit-tested; it is checked by lint, build and review.
