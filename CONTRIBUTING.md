# Contributing to Pocket Tasks

Thanks for helping out! Bug reports, ideas and pull requests are all welcome.

## Setup

1. Fork the repository and clone your fork.
2. Install [Node.js](https://nodejs.org/) 22.12 or newer (`nvm use` picks up `.nvmrc`).
3. Install dependencies and start the dev server:

   ```sh
   npm install
   npm run dev
   ```

## Making a change

1. Create a branch from `main`, for example `fix/edit-escape-key` or `feat/due-dates`.
2. Make your change. Keep task logic pure (no DOM, no storage) in `src/tasks.ts`, and add or update tests next to the code you touch.
3. Before opening a pull request, make sure these all pass:

   ```sh
   npm run typecheck
   npm test
   npm run build
   npm run test:e2e   # real-browser tests; first time: npx playwright install chromium
   ```

4. Open a pull request against `main` and fill in the template.

## Guidelines

- Keep pull requests small and focused on one thing. Open an issue first for larger changes.
- Write commit messages in the imperative, ideally with a type prefix: `feat: add due dates`, `fix: keep focus after editing`, `docs: clarify deploy steps`.
- Keep the app dependency-free at runtime and accessible by keyboard and screen reader.
- Update the README and `CHANGELOG.md` when behaviour changes.

## Releasing

Releases are automatic. To ship a new version:

1. Bump `version` in `package.json` following [Semantic Versioning](https://semver.org/) (run `npm version <patch|minor|major> --no-git-tag-version` to update the lockfile too).
2. Move the notes from `[Unreleased]` in `CHANGELOG.md` into a new `## [x.y.z] - YYYY-MM-DD` section.
3. Merge to `main`. Once CI passes, the Release workflow creates the `vx.y.z` tag and a GitHub Release with those notes and a zip of the built app. It fails with a clear error if the changelog section is missing.

Maintainers: repository settings and other owner-only steps are in [docs/maintaining.md](docs/maintaining.md).

## Reliability rules

People rely on this app for their daily tasks, so a few rules are firm:

- **Never lose user data.** Any change to how tasks are stored must keep reading the old format; see the [compatibility promise](docs/data-format.md#compatibility-promise). Add a test that loads data saved by the previous version.
- **Anything that removes tasks must be undoable**, or ask first.
- **No requests to other sites.** No analytics, fonts, CDNs or APIs. The Content Security Policy in `vite.config.ts` enforces this; don't loosen it.
- **No runtime dependencies.** Dev dependencies are fine.
- **No surprise updates.** Don't reload the page or change behaviour while someone is using it.

## Code of Conduct

By taking part you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
