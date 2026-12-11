# Pocket Tasks

A tiny, fast, offline-friendly to-do app. No account, no server: your tasks stay in your browser.

![Pocket Tasks screenshot](docs/screenshot.png)

## Features

- Add, edit (double-click or the edit button) and delete tasks
- Filter by **All**, **Active** or **Completed** (the filter lives in the URL, so it is bookmarkable)
- Mark all tasks complete in one click, and clear completed tasks
- Saved in your browser with `localStorage`, and kept in sync across open tabs
- Keyboard and screen-reader friendly
- Light and dark mode that follows your system setting
- No tracking, no analytics, no server

## Demo

Once GitHub Pages is enabled, the app is published at `https://Marioader1.github.io/pocket-tasks/`.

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
| `npm test`           | Run the test suite once                        |
| `npm run test:watch` | Run tests in watch mode                        |

## Project structure

```text
index.html        App shell
src/main.ts       Entry point: mounts the app
src/app.ts        Rendering and event handling
src/tasks.ts      Pure task logic (add, toggle, rename, filter, ...)
src/storage.ts    Loading and saving tasks in localStorage
src/style.css     Styles, including dark mode
src/*.test.ts     Tests, kept next to the code they cover
```

## Deploying

The included workflow publishes the app to GitHub Pages:

1. In your repository, open **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **GitHub Actions**.

The deploy workflow then runs on every push to `main`. The build uses relative paths, so `dist/` also works on any other static host.

## Contributing

Contributions are welcome. Please read [CONTRIBUTING.md](CONTRIBUTING.md) and follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## License

[MIT](LICENSE)
