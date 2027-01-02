# TeamAICoder

**An open-source desktop workbench for running many software projects at once, with AI coding agents doing the building.**

TeamAICoder gives every project one window, organised by stage of the lifecycle: Ideas, Design, Plan & Track, Build, Test, Deploy, Operate and Promote, plus Issues across them. Each section is a set of tabs, which can be files, terminals or embedded web pages, rooted in the folders you assign to it. Run Claude Code, Codex or any CLI agent in a terminal tab, keep the spec open beside it, and have the project's GitHub board in the next tab.

> **Status: early.** macOS is the supported platform. The app works day to day for local folders, terminals and web tabs. Remote agents on Kubernetes, a shared API and an MCP server are on the [roadmap](docs/roadmap.md).

## Your first 10 minutes

You need a Mac with macOS 12 or later (Apple silicon or Intel). Claude Code is optional, but it's what the app is built around. It runs under your own Claude account, which pays for its use; TeamAICoder holds no AI keys and makes no AI calls of its own. Each step takes a minute or two.

1. **Download.** Get `TeamAICoder-<version>-mac-arm64.dmg` (Apple silicon) or `-mac-x64.dmg` (Intel) from the [latest release](https://github.com/teamaicoder/teamai-desktop/releases/latest). Not sure which you have? Apple menu ▸ About This Mac: a "Chip" line means Apple silicon.
2. **Install.** Open the `.dmg` and drag TeamAICoder to Applications, then open it from Applications. The app is signed and notarised by Apple, so macOS asks only whether to open an app downloaded from the Internet: choose **Open**.
3. **Open a project.** Click **Projects** at the left of the top bar, choose **Add project folder…** and pick a repo. The button now shows the project's name, the sidebar shows its files, and every section opens at that project.

   ![The Projects menu in the top bar](docs/images/first-10-projects.png)

4. **Start an agent.** In Build, click **+ ▸ New Terminal**, click inside the terminal, and type `claude`. The first time, Claude Code asks you to pick a look and sign in to your Claude account; that's Claude Code's own setup, not TeamAICoder's. No Claude Code yet? [Install it](https://code.claude.com/docs/en/setup), then open a new terminal tab so the new command is found. Codex or any other CLI agent works the same way.
5. **Chat beside a preview.** Click **+ ▸ New Chat + Preview**, click inside the terminal on the left and start your agent there. The right side stays empty until a page is opened: pages your agent opens (`$BROWSER`, Python's `webbrowser`) land there, or type an address in its bar.

   ![Chat + Preview: a terminal on the left and the page it opened on the right](docs/images/first-10-chat-preview.png)

6. **Sign in once.** Click **+ ▸ New Browser**, type `github.com` in the address bar, press Return and sign in. Every browser tab, and the **Issues** section's project boards, share that sign-in, and it's kept across restarts.
7. **Quit and reopen.** Press ⌘Q, then open the app again. Your tabs come back. Terminals start a fresh shell in the folder they were in, and one that was running `claude` picks up its conversation with `claude --continue`. That needs it to be the only terminal running `claude` in its folder: two in one folder both come back as plain shells, because they'd resume the same conversation. A command that was still running doesn't come back.

Something didn't work, or was confusing? [Tell us](https://github.com/teamaicoder/teamai-desktop/issues/new?template=feedback.yml): a sentence and a screenshot are plenty. More detail is in [Getting started](docs/getting-started.md), [Troubleshooting](docs/troubleshooting.md) and [Questions people ask first](docs/faq.md); [Reporting a problem](docs/reporting-a-problem.md) says what to include.

## Features

- **Lifecycle sections.** Eight top-level sections, each with its own folder, file tree and tab strip, so ideas, plans and deploy notes don't end up in one pile. Choosing a project opens each one at its usual folder in the project (`specs/`, `marketing/` and so on).
- **Integrated terminals.** Real PTYs (node-pty + xterm.js), opened in any folder. Run `claude`, `codex`, `npm test` or anything else.
- **Embedded browser tabs.** GitHub Projects, CI, analytics and docs sit next to the code, not in another app. Sign in once, as in a normal browser: the sign-in is shared by every browser tab and kept across restarts.
- **Chat + Preview.** A terminal for your agent on the left and a live preview on the right, with a draggable divider. Ask the agent to edit a SharePoint or Google Docs file and watch the change land beside the chat.
- **Markdown-first editing.** WYSIWYG and source modes, live reload when an agent edits the file, and links between markdown files that work.
- **Code editor.** CodeMirror with syntax highlighting for common languages.
- **Projects.** Add a repo or folder as a project, or import many at once from a folder of Markdown files. The project switcher in the top bar opens a project's folder in every section and lists its apps: by default one per repo, matched to the checkouts on your disk, or the apps you declare in the project's `teamaicoder.json`, each a named list of repos or monorepo sub-folders.
- **Issue Tracking.** Each app's GitHub Project board in its own tab, signed in with the same browser session as your other tabs.
- **Picks up where you left off.** Relaunching reopens your tabs in every section: files, terminals (in the folder they were in), browser and Chat + Preview tabs. A terminal that was running `claude` resumes its conversation with `claude --continue` (one per folder; [details](docs/getting-started.md)).
- **Pages open inside the app.** Tools run in an app terminal that open a browser (Python's `webbrowser`, `$BROWSER file.html`, `teamai-open`) show the page in the app's preview, beside the terminal, instead of in your normal browser.
- **Status boards.** Pin a status page as the first tab of a section (Plan & Track by default): it refreshes in the background each time you open the section, and can switch between all projects and the active one. Buttons on the board can open Claude Code on an item in its project, or send an answer to a script of yours and refresh the board ([how](docs/getting-started.md#acting-on-board-items)).
- **Starred folders**, so you can jump between projects quickly.

## Build from source

Requirements: macOS, [Node.js](https://nodejs.org/) 20 or later, and the Xcode Command Line Tools (`xcode-select --install`). node-pty compiles a native module.

```bash
git clone https://github.com/teamaicoder/teamai-desktop.git
cd teamai-desktop
npm install      # also rebuilds node-pty for Electron
npm run setup    # copies xterm, CodeMirror and Toast UI Editor into renderer/vendor/
npm start
```

To build the app and install it into `/Applications`, see [Building and installing](docs/building-and-installing.md).

## Documentation

| Guide | For |
|---|---|
| [Getting started](docs/getting-started.md) | First launch, sections, folders, tabs, where settings are stored |
| [Building and installing](docs/building-and-installing.md) | Packaging the `.app`, installing it, optional code signing |
| [Troubleshooting](docs/troubleshooting.md) | node-pty, missing vendor assets, Gatekeeper |
| [Roadmap](docs/roadmap.md) | Where the project is heading |
| [Contributing](CONTRIBUTING.md) | Development setup, tests, pull requests |

> **Hot reload scope:** `npm run dev` watches renderer files (HTML/CSS/JS in `renderer/`) and restarts the main process when `main.js` changes. Changes to `app.js` that rewire event listeners at startup (e.g. the tab bar `+` button) require a **full restart** (`Ctrl-C` then `npm run dev`). Hot reload reloads the file but doesn't re-run startup wiring.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start with hot reload (renderer reloads on save, main restarts on `main.js` change) |
| `npm start` | Start without hot reload |
| `npm run setup` | Copy vendor assets from `node_modules` into `renderer/vendor/` |
| `npm test` | Run Jest unit tests |
| `npm run test:ui` | Run Playwright UI tests against the real Electron app |
| `npm test -- --testPathPattern=ipc-handlers` | Run a single test file |
| `npm run dist` | Package for macOS |
| `make install` | Build and copy the app into `/Applications` |
| `make default-markdown` | Make TeamAICoder the default app for Markdown files |
| `make icon` | Rebuild the app icon from `build/icon.svg` |

## Architecture

Follows Electron's standard two-process model with strict context isolation.

### Main process (`main.js`, `main/handlers.js`)
- `main.js` — creates the `BrowserWindow`, registers all `ipcMain` handlers, manages the PTY map.
- `main/handlers.js` — pure Node functions for fs, prefs, git, and PTY lifecycle. No Electron imports; dependencies are injected for testability.

### Preload (`preload.js`)
- Exposes `window.api` to the renderer via `contextBridge`.
- IPC channels are namespaced by domain: `fs:*`, `prefs:*`, `git:*`, `pty:*`, `md:*`, `dialog:*`.
- Markdown rendering (`marked`) runs in the main process via `md:render` IPC.

### Renderer (`renderer/`)
- Single-page app: `index.html` + `app.js` + `styles.css`. No framework, no bundler.
- Tab system is IndexedStack-style — all panes stay in the DOM, active one shown via `.active` class.
- File tabs keyed by path; terminal tabs keyed by `terminal_${dir}_${timestamp}`.

### Tests (`tests/`)
- Jest, Node environment (no Electron). Handlers are tested by importing `main/handlers.js` directly with injected mocks. File system tests use `os.tmpdir()` — no mocking.

## Licence

[MIT](LICENSE)
