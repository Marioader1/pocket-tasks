# Changelog

All notable changes to this project are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [1.0.0] - 2026-12-11

This release is about being safe to rely on day to day.

### Added

- Works offline after the first visit, and can be installed as an app.
- Undo after deleting a task, clearing completed tasks, or emptying a title.
- **Export backup** and **Import backup** (plain JSON, merges without overwriting).
- A warning when the browser can't save changes, or blocks saving entirely.
- The app version is shown at the bottom of the page.
- Real-browser tests in CI, including an offline test.
- Documented data format and compatibility promise (`docs/data-format.md`).
- Automatic GitHub Releases, each with a ready-to-host zip of the app, once CI passes.

### Changed

- Saved data that can't be read is now copied aside instead of being overwritten.
- Duplicate task ids in saved data are dropped on load.
- The app asks the browser to keep its storage when space runs low.
- A strict Content Security Policy blocks all requests to other sites.
- GitHub Actions are pinned to exact commit SHAs.

## [0.1.0] - 2026-12-11

### Added

- Initial release: add, edit, complete and delete tasks.
- All / Active / Completed filters stored in the URL.
- Mark all complete and clear completed.
- Tasks saved in `localStorage` and synced across tabs.
- Light and dark mode.
- GitHub Actions for CI and GitHub Pages deployment.

[Unreleased]: https://github.com/Marioader1/pocket-tasks/compare/v1.0.0...HEAD
[1.0.0]: https://github.com/Marioader1/pocket-tasks/releases/tag/v1.0.0
[0.1.0]: https://github.com/Marioader1/pocket-tasks/tree/4e55e2ee6a263c36e06be3bde6a5c06a5a09b941
