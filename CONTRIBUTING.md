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
   ```

4. Open a pull request against `main` and fill in the template.

## Guidelines

- Keep pull requests small and focused on one thing. Open an issue first for larger changes.
- Write commit messages in the imperative, ideally with a type prefix: `feat: add due dates`, `fix: keep focus after editing`, `docs: clarify deploy steps`.
- Keep the app dependency-free at runtime and accessible by keyboard and screen reader.
- Update the README and `CHANGELOG.md` when behaviour changes.

## Code of Conduct

By taking part you agree to follow our [Code of Conduct](CODE_OF_CONDUCT.md).
