# Pocket Tasks

A small, dependable to-do app. It works offline, needs no account, and your tasks never leave your device.

![Pocket Tasks screenshot](docs/screenshot.png)

## Built to be depended on

Pocket Tasks is meant to be the boring, reliable kind of tool you stop thinking about.

- **Works offline.** After the first visit the whole app is cached on your device. It opens instantly with or without a connection, and you can install it to your home screen or desktop.
- **Your data stays yours.** No account, no analytics, no server. A strict Content Security Policy stops the page from contacting any other site, so your tasks can't be sent anywhere.
- **It doesn't lose your tasks.**
  - Deleting a task, clearing completed tasks or emptying a title can be undone.
  - If your browser refuses to save (for example, storage is full), the app tells you instead of failing silently.
  - If saved data is ever damaged, the app copies it aside before anything can overwrite it.
  - It asks the browser to keep its storage when space runs low.
- **You can always leave.** **Export backup** downloads your tasks as plain JSON. **Import backup** merges them back in without overwriting anything. The format is [documented](docs/data-format.md).
- **Updates never surprise you.** New versions download in the background and apply the next time you open the app, never mid-use. Saved data from older versions always keeps working; see [compatibility](docs/data-format.md#compatibility-promise).
- **Little to break.** No runtime dependencies. Every change runs unit tests, page tests, and real-browser tests (including an offline test) before it ships.

## Features

- Add, edit (double-click or the edit button) and delete tasks
- Filter by **All**, **Active** or **Completed** (the filter lives in the URL, so it is bookmarkable)
- Mark all tasks complete in one click, and clear completed tasks
- Saved in your browser with `localStorage`, and kept in sync across open tabs
- Undo for deletions, plus backup export and import
- Works offline and can be installed as an app
- Keyboard and screen-reader friendly
- Light and dark mode that follows your system setting
- No tracking, no analytics, no server

## Demo

Try it live: **[marioader1.github.io/pocket-tasks](https://marioader1.github.io/pocket-tasks/)**

## Getting started

You need [Node.js](https://nodejs.org/) 22.12 or newer.

```sh
git clone https://github.com/Marioader1/pocket-tasks.git
cd pocket-tasks
npm install
npm run dev
```

Then open the local URL that Vite prints.

## Scripts

| Command              | What it does                                   |
| -------------------- | ---------------------------------------------- |
| `npm run dev`        | Start the dev server with hot reload           |
| `npm run build`      | Type-check and build to `dist/`                |
| `npm run preview`    | Serve the production build locally             |
| `npm run typecheck`  | Run the TypeScript compiler without emitting   |
| `npm test`           | Run the unit and page tests once               |
| `npm run test:watch` | Run tests in watch mode                        |
| `npm run test:e2e`   | Build, then run real-browser tests (Playwright) |

## Project structure

```text
index.html        App shell
src/main.ts       Entry point: mounts the app
src/app.ts        Rendering and event handling
src/tasks.ts      Pure task logic (add, toggle, rename, filter, undo, merge, ...)
src/storage.ts    Loading and saving tasks in localStorage, without ever losing data
src/backup.ts     Backup export and import
src/service-worker.js  Offline support (the build fills in the file list)
src/style.css     Styles, including dark mode
src/*.test.ts     Unit and page tests, kept next to the code they cover
e2e/              Real-browser tests of the production build
public/           Icons and the install manifest
docs/             Data format and screenshots
```

## Deploying

The included workflow publishes the app to GitHub Pages:

1. In your repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

The deploy workflow then runs on every push to `main`. The build uses relative paths, so `dist/` also works on any other static host.

To host your own copy of a specific version, download the zip from [Releases](https://github.com/Marioader1/pocket-tasks/releases) and serve its contents from any static web server.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE)
