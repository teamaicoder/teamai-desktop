# TeamAICoder

**An open-source desktop workbench for running many software projects at once, with AI coding agents doing the building.**

TeamAICoder gives every project one window, organised by stage of the lifecycle: Ideas, Design, Plan & Track, Build, Test, Deploy, Operate and Promote, plus Issues across them. Each section is a set of tabs, which can be files, terminals or embedded web pages, rooted in the folders you assign to it. Run Claude Code, Codex or any CLI agent in a terminal tab, keep the spec open beside it, and have the project's GitHub board in the next tab.

> **Status: early.** macOS is the supported platform. The app works day to day for local folders, terminals and web tabs. Remote agents on Kubernetes, a shared API and an MCP server are on the [roadmap](docs/roadmap.md).

## Features

- **Lifecycle sections.** Eight top-level sections, each with its own folder, file tree and tab strip, so ideas, plans and deploy notes don't end up in one pile. Choosing a project opens each one at its usual folder in the project (`specs/`, `marketing/` and so on).
- **Integrated terminals.** Real PTYs (node-pty + xterm.js), opened in any folder. Run `claude`, `codex`, `npm test` or anything else.
- **Embedded browser tabs.** GitHub Projects, CI, analytics and docs sit next to the code, not in another app. Sign in once, as in a normal browser: the sign-in is shared by every browser tab and kept across restarts.
- **Chat + Preview.** A terminal for your agent on the left and a live preview on the right, with a draggable divider. Ask the agent to edit a SharePoint or Google Docs file and watch the change land beside the chat.
- **Markdown-first editing.** WYSIWYG and source modes, live reload when an agent edits the file, and links between markdown files that work.
- **Code editor.** CodeMirror with syntax highlighting for common languages.
- **Projects.** Import your projects from a portfolio folder of markdown files. The project switcher in the top bar opens a project's folder in every section and lists its apps: by default one per repo, matched to the checkouts on your disk, or the apps you declare in the project's `teamaicoder.json`, each a named list of repos or monorepo sub-folders.
- **Issue Tracking.** Each app's GitHub Project board in its own tab, signed in with the same browser session as your other tabs. **Chat** opens your own Claude Code beside the board, in the app's folder: it reads issues, pull requests and the board freely, shows the exact `gh` command and waits for your yes before any change, and blocks the usual commands to close, delete, merge or push. It uses your Claude Code and `gh` sign-ins; TeamAICoder holds no key.
- **Picks up where you left off.** Relaunching reopens your tabs in every section: files, terminals (in the folder they were in), browser and Chat + Preview tabs. A terminal that was running `claude` resumes it with `claude --continue`.
- **Pages open inside the app.** Tools run in an app terminal that open a browser (Python's `webbrowser`, `$BROWSER file.html`, `teamai-open`) show the page in the app's preview, beside the terminal, instead of in your normal browser.
- **Status boards.** Pin a status page as the first tab of a section (Plan & Track by default): it refreshes in the background each time you open the section, and can switch between all projects and the active one. Buttons on the board can open Claude Code on an item in its project, or send an answer to a script of yours and refresh the board ([how](docs/getting-started.md#acting-on-board-items)).
- **Starred folders**, so you can jump between projects quickly.
- **New-version notice, off by default.** Tick *Help ▸ Check for New Versions* and, at most once a day, the app asks GitHub's public releases API for the latest TeamAICoder release. If there's a newer one, the top bar shows "0.1.2 is out · Download", which opens the release page in your browser; × hides it until the next version. The request carries no cookies, account or details about you or your machine (the user agent is just `TeamAICoder`), and nothing is downloaded or installed. Unticked, the app makes no such request.
- **GitHub sign-in.** In builds where GitHub sign-in is set up, *Sign in to GitHub* at the right of the top bar gives you a short code to enter on GitHub's device page, then shows your account. The token is kept in your system keychain (macOS Keychain; on Linux, the secret service), never in the preferences file, and no other part of the app sees it. Sign out forgets it here; GitHub's settings page removes the app's access there too. Signing in asks for no scopes yet: it only reads who you are. Boards in Issues don't need it.

## Quick start

Requirements: macOS, [Node.js](https://nodejs.org/) 20 or later, and the Xcode Command Line Tools (`xcode-select --install`). node-pty compiles a native module.

```bash
git clone https://github.com/teamaicoder/teamai-desktop.git
cd teamai-desktop
npm install      # also rebuilds node-pty for Electron
npm run setup    # copies xterm, CodeMirror and Toast UI Editor into renderer/vendor/
npm start        # the first start downloads Electron, about 100 MB
```

It also runs from source on Linux, with `build-essential` and `python3` installed for node-pty. Linux isn't a packaged or tested platform yet; on Ubuntu 24.04, see [Troubleshooting](docs/troubleshooting.md#linux-the-suid-sandbox-helper-binary-was-found-but-is-not-configured-correctly).

To build the app and install it into `/Applications`, see [Building and installing](docs/building-and-installing.md).

## Documentation

| Guide | For |
|---|---|
| [Getting started](docs/getting-started.md) | First launch, sections, folders, tabs, where settings are stored |
| [Building and installing](docs/building-and-installing.md) | Packaging the `.app`, installing it, optional code signing, the Linux `.deb` preview |
| [Troubleshooting](docs/troubleshooting.md) | node-pty, missing vendor assets, Gatekeeper |
| [Roadmap](docs/roadmap.md) | Where the project is heading |
| [Contributing](CONTRIBUTING.md) | Development setup, tests, pull requests |

> **Hot reload scope:** `npm run dev` watches renderer files (HTML/CSS/JS in `renderer/`) and restarts the main process when `main.js` changes. Changes to `app.js` that rewire event listeners at startup (e.g. the tab bar `+` button) require a **full restart** (`Ctrl-C` then `npm run dev`). Hot reload reloads the file but doesn't re-run startup wiring.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with hot reload (renderer reloads on save, main restarts on `main.js` change) and DevTools open |
| `npm start` | Start without hot reload or DevTools |
| `npm run setup` | Copy vendor assets from `node_modules` into `renderer/vendor/` |
| `npm test` | Run Jest unit tests |
| `npm run test:ui` | Run Playwright UI tests against the real Electron app |
| `npm test -- --testPathPattern=ipc-handlers` | Run a single test file |
| `npm run dist` | Package for macOS |
| `npm run dist:linux` | Package the Linux `.deb` preview (run on Linux) |
| `make install` | Build and copy the app into `/Applications` |
| `make default-markdown` | Make TeamAICoder the default app for Markdown files |
| `make icon` | Rebuild the app icon from `build/icon.svg` |

## Architecture

Follows Electron's standard two-process model with strict context isolation.

### Main process (`main.js`, `main/handlers.js`)
- `main.js` — creates the `BrowserWindow`, registers all `ipcMain` handlers, manages the PTY map.
- `main/handlers.js` — pure Node functions for fs, prefs, git, and PTY lifecycle. No Electron imports; dependencies are injected for testability.
- `main/update-check.js` — versions, the once-a-day rule and what the new-version notice offers, also without Electron imports.
- `main/github-auth.js` — GitHub's device flow and the keychain-backed token store, also without Electron imports.

### Preload (`preload.js`)
- Exposes `window.api` to the renderer via `contextBridge`. The main window is sandboxed, so the preload uses no Node modules.
- IPC channels are namespaced by domain: `fs:*`, `prefs:*`, `git:*`, `pty:*`, `md:*`, `dialog:*`.
- Markdown rendering (`marked`) runs in the main process via `md:render` IPC, and the renderer filters the HTML before showing it.

### Renderer (`renderer/`)
- Single-page app: `index.html` + `app.js` + `styles.css`. No framework, no bundler.
- Tab system is IndexedStack-style — all panes stay in the DOM, active one shown via `.active` class.
- File tabs keyed by path; terminal tabs keyed by `terminal_${dir}_${timestamp}`.

### Tests (`tests/`)
- Jest, Node environment (no Electron). Handlers are tested by importing `main/handlers.js` directly with injected mocks. File system tests use `os.tmpdir()` — no mocking.

## Licence

[MIT](LICENSE)
