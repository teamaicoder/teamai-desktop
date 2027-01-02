# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

> **Read the README first.** `README.md` contains setup steps, commands, architecture overview, and important notes about hot reload behaviour. Refer to it before making changes.

## Repository policy

This is a **public GitHub repository** (`github.com/teamaicoder/teamai-desktop`). Before pushing any commit:

- All code must be production-quality — no debug hacks, commented-out dead code, or TODO shortcuts.
- **Never commit secrets, API keys, tokens, passwords, or environment-specific data.** If a file contains any of these, abort and ask the user to handle it manually.
- Never commit `.env` files or any file with credentials, even if they look like examples.
- Review diffs for accidental inclusion of local paths, personal data, or internal hostnames before pushing.

## Commands

```bash
npm run dev       # Start app with hot reload and DevTools (passes --dev; renderer reloads on file save, main restarts on main.js change)
npm start         # Start app without hot reload or DevTools
npm test          # Run all tests
npm test -- --testPathPattern=ipc-handlers   # Run a single test file
npm run setup     # Copy all vendor assets into renderer/vendor/ (xterm, CodeMirror, Toast UI Editor)
```

There is no build step — the renderer is plain HTML/CSS/JS served directly from disk.

`node-pty` is a native module. After `npm install`, run `npm run setup` if vendor assets are missing, and `npm run postinstall` (or `electron-rebuild -f`) if node-pty fails to load.

## Architecture

The app follows Electron's standard two-process model with strict context isolation:

**Main process** (`main.js`, `main/handlers.js`)
- `main.js` — creates the `BrowserWindow`, registers all `ipcMain` handlers, manages the PTY map (`ptys: Map<id, pty>`), and pipes renderer console output to the terminal.
- `main/handlers.js` — pure Node functions for fs, prefs, git (`execFile git rev-parse`: never through a shell, as folder names come from untrusted repos), and PTY lifecycle. Designed to be injectable for tests (no Electron imports; `nodePty` and `ptys` are passed in explicitly).
- `main/chat-agent.js` — the Issues chat agent's launch command (`chatAgentCommand`), built in main by `issues:chat-command` from prefs on disk: `claude --permission-mode manual --setting-sources '' --settings <file> --strict-mcp-config --append-system-prompt-file <file>`. The rules and brief are written afresh at every start (`writeChatFiles`) into `userData/chat/<hash>/` (folder 0700, files 0600, replaced rather than overwritten so a swapped-in link is never followed), and the chat's own rules deny Edit/Write there: a terminal line is cut at 1024 characters on macOS, and an issue can't change the rules for next time. Rules: gh reads allowed; shell commands that read files ask; hidden files and keys denied to Read/Grep/Glob; close, delete, transfer, merge, push, `gh api`, `gh repo` denied; everything else asks. The user's, repo's and local Claude Code settings aren't loaded, so no allow rule elsewhere widens them. On macOS the sandbox is on too (gh excluded). `tests/agent/chat-limits.js` checks the rules against the real Claude Code with a stand-in `gh` serving hostile issues (run by hand; uses the signed-in Claude account).
- `main/web-guards.js` — pure rules main.js attaches to the sessions: the main window runs only the app's own scripts; a local page in a browser tab loads files only from its own folder and below (no hidden files, nothing when the page is in the home folder or root); every session refuses permissions except copying and full screen; a Status tab's `teamaicoder://` links act only while it shows a local page or a page on the configured board's site.

**Preload** (`preload.js`)
- Exposes `window.api` to the renderer via `contextBridge`. This is the only bridge between the sandboxed renderer and Node. All calls go through IPC channels prefixed by domain: `fs:*`, `prefs:*`, `git:*`, `pty:*`, `md:*`, `dialog:*`, `browser:*`, `workbench:*`, `projects:*`, `preview:*` (`preview:open`, pages sent from terminals), `home:*` (status boards), `update:*` (the new-version notice), `github:*` (sign-in).
- The main window is **sandboxed** (`sandbox: true`, `contextIsolation: true`, `nodeIntegration: false`; `tests/ui/security.test.js` fails if any of these change). The preload therefore has no Node modules, only `contextBridge` and `ipcRenderer`. Path helpers are `window.TacPaths` (`renderer/paths.js`, matching `path.posix`, unit-tested against it); `homedir()` is fetched once with a sync IPC.
- Markdown rendering (`marked`) runs in the main process via `md:render`. The renderer filters the HTML with `TacSafeHtml.fragment()` (`renderer/safe-html.js`: a fixed list of elements and attributes, http/https/mailto links, no frames, scripts, forms, styles, `id`/`name` or `on*` handlers) before showing it, because Markdown files come from anywhere.
- A previewed HTML file loads nothing from the web (images, fonts, styles) until the user presses **Load remote content** in its bar: main's default-session `onBeforeRequest` cancels every http(s)/ws request from the main window unless the request's frame belongs to a preview in `previewRemoteAllowed` (`preview:remote`, reset for every new preview, never saved), and tells the window once with `preview:remote-blocked`. Requests main makes itself (no web contents) aren't affected.
- No frame may load in the main window except an HTML file the user opened in a preview tab: the renderer registers it with `preview:allow-frame`, and `will-frame-navigate` blocks every other subframe. The HTML preview iframe is sandboxed without scripts.
- The main window opens no other windows (`setWindowOpenHandler` denies all; http/https go to the system browser), and `will-navigate` keeps it on `index.html`.

**Renderer** (`renderer/`)
- Single-page app: `index.html` + `app.js` + `styles.css`. No framework, no bundler.
- `sections.js` — what each section is for. Phases whose own view isn't built yet are **early**: the intro says what works today and what comes next, and `EARLY_SECTIONS` picks how the top bar shows them (`'dimmed'`, the default, or `'coming-soon'`, one menu entry for all of them).
- `session.js` — pure functions for the saved session (`prefs.session`): serialise tabs, normalise a saved session, decide which terminals resume `claude --continue`. Loaded as a plain `<script>` (`window.TacSession`) and `require()`d by `main/handlers.js`, `main.js` and the unit tests — keep it free of DOM and Node APIs.
- `sections.js` — what each top-level section is for (`SECTION_INFO`: the seven phases in order, plus Issues, Design and Workbench), the nav tab tooltips and the intro a section shows when nothing is open in it. A phase's own view that isn't built yet is named in the intro ("Not built yet: …"), never drawn as a mock-up. Plain `<script>` (`window.TacSections`), also `require()`d by the unit tests.
- `app.js` has three layers: **state** (plain object at top), **sidebar** (file tree, starred folders, git badges), and **tab system** (IndexedStack-style — all panes stay in the DOM, only the active one is visible via `.active` class).
- Tabs are keyed by file path for file tabs, and `terminal_${dir}_${timestamp}` for terminal tabs.
- PTY data flows: main process → `pty:data` IPC event → `terminals Map<ptyId, {term, fitAddon}>` → xterm.js write.

**Session restore**
- Each terminal resumes its own Claude Code conversation: `pty:info` reads Claude Code's record for the terminal's foreground process (`<$CLAUDE_CONFIG_DIR or ~/.claude>/sessions/<pid>.json`, only `sessionId` (a UUID) and `cwd` (must be the terminal's)) into the entry's `claudeSession`, and restore runs `claude --resume <id>` (`claudeResumeCommands` in `session.js`). Entries without an ID keep the one-per-folder `claude --continue` rule. Start Claude here and the Issues chat start `claude --session-id <uuid>` themselves; the chat open at quit is saved as `session.issuesChat` and reopens with `--resume` on the first visit to Issues with its project active.
- The renderer saves `prefs.session` (debounced on tab changes, and every 30 s) with each section's tabs and active tab. Terminal entries carry the live `ptyId`; the renderer asks `pty:info` for each terminal's cwd and foreground process (ps/lsof) and records `claude: true` when Claude Code is in the foreground. On `before-quit`, main refreshes the saved entries from the live shells synchronously, so a `claude` still running at quit is resumed.
- Build's tabs are restored in `init()`; each section's tabs on its first visit (sections initialise lazily). Until then a section's saved tabs are carried over unchanged.
- Tab ids get a `uid()` suffix because restore creates several tabs in the same millisecond.

**Opening pages from terminals: the socket/env contract**
- Main listens on a Unix socket (`tac.sock` in userData, mode 0600; a temp path if that would exceed the socket path limit). A client sends one JSON line `{"url": "...", "ptyId": "..."}` and gets back `{"ok": true}` or `{"ok": false}`. Only `http:`, `https:` and `file:` URLs are accepted (`parseOpenRequest` in `main/handlers.js`).
- Every PTY gets: `BROWSER` (path to `scripts/teamai-open`), `TEAMAICODER_SOCKET`, `TEAMAICODER_PTY_ID` (the PTY's id) and `TEAMAICODER_NODE` (`process.execPath`). `scripts/teamai-open` runs `scripts/teamai-open.js` under `ELECTRON_RUN_AS_NODE=1`; if the socket can't be reached it falls back to the system opener. Both scripts are `asarUnpack`ed in packaged builds and `main.js` resolves the unpacked path.
- The renderer (`openFromTerminal`) routes by `ptyId`: a split tab's own preview, else a new browser tab after the owning terminal tab, else a new tab in the section owning the bottom terminal, else Build.
- This socket is the intended base for a future MCP `preview_open` tool: an MCP server started from an app terminal inherits these variables and can send the same message.

**Apps (`teamaicoder.json`)**
- An app is a named list of repo/folder paths (`{ "apps": [{ "name", "paths": [...] }] }` in the project folder; paths relative to it, `~/` or absolute). Pure helpers in `main/handlers.js`: `parseAppsFile` (drops invalid entries with a message), `resolveAppPath`, `appPathSpec`, `defaultApps` (one per repo when there's no file), `resolveApps`, `loadProjectApps` (→ `{ source: 'file' | 'default', file, apps, errors }`; an unusable file falls back to the default with its errors), `createAppsFile` (`wx`: never overwrites).
- `projects:apps { slug }` and `projects:create-apps-file { slug }` look the project up in prefs on disk, never take a path from the renderer. `projects:apps` also `fs.watchFile`s that project's file (2 s; 300 ms under test) and main sends `projects:apps-changed`; the renderer re-fetches (`refreshProjectApps`) and re-renders the Build sidebar (`renderProjectRepos`). Other keys in the file are reserved for the rest of the project file (section folders, tab layout).

**Section folders**
- Sections are `FileBrowserSection`s in `SECTIONS` (`ideas`, `design`, `plan`, `test`, `deploy`, `operate`, `promote`), also listed in `SECTION_IDS` (`renderer/session.js`) and `HOME_SECTIONS` (`main/handlers.js`). Add a section in all three plus `index.html`.
- Choosing a project calls `projects:section-folders { slug }` → `sectionStartFolders(root)`: each section's first existing folder from `SECTION_FOLDER_CONVENTION`, else the project folder. `setRoot(root, start)` keeps the project folder as the section's root and opens `start` (deferred to first visit via `_pendingRoot`/`_pendingStart`).

**Issue Tracking (the Issues section)**
- A top-level section (`#section-issues`, not a `FileBrowserSection`): one preview view (`browser:create`, the shared `persist:preview` session, so the browser-tab GitHub sign-in applies) showing the active app's board. No GitHub token is involved.
- `prefs.issueBoards[<slug>][<app name>] = url` and `prefs.issuesApp[<slug>] = app name`, normalised by `normalizeIssueBoards` / `normalizeIssuesApp`. URL checks are in `renderer/boards.js` (`normalizeBoardUrl`: http(s) only, 2000 chars; `isGitHubProjectUrl`: a hint in the dialog, not a gate), a plain `<script>` (`window.TacBoards`) also `require()`d by `main/handlers.js` and the tests.
- `renderIssues()` runs on section visits and after `refreshProjectApps()`; the view is created on the first visit with a board, not at launch. `positionIssues()` hides it when the section isn't active, there's no board, or the board dialog or project menu is open. Browser events for its view are routed to `onIssuesBrowserEvent` (URL label, back/forward, `open-tab` → a Build browser tab). `issues` is in the session's top sections, so a relaunch can reopen on it.

**Section home (status board)**
- `prefs.sectionHome[<section>] = { refresh, page, projectRefresh, actionCommand }`, normalised by `normalizeSectionHome` (`~` and paths become `file://` URLs). The renderer adds a pinned, non-closable `type: 'home'` tab first in that `FileBrowserSection` (`ensureHome`, on init and every visit); it isn't saved in the session, so restore never duplicates it.
- `home:refresh` (main) runs the command read from prefs on disk, never from the renderer, in `$SHELL -lc` (cwd: home, or the project root for `projectRefresh` with `{root}` shell-quoted). 90 s timeout, one run per section/mode/project at a time. A project run's page path comes from `parseRenderedPage(stdout)`. The renderer throttles automatic runs to one per 2 minutes per view.
- `setActiveTab(id, { auto })`: only user choices (`auto: false`) mark `movedFromHome`, which stops the Status tab grabbing focus on later visits in the same session.

**Board actions: the `teamaicoder://` contract** (board pages are built against this; don't change it without updating them)
- The Status tab's view is created with `browser:create { home: <section> }`; main records `view.homeSection`. Only such views act on `teamaicoder://` URLs. Every other preview view (browser and split tabs, popups) drops them, and the preview session registers the scheme (204, empty) so nothing reaches the OS.
- `file://` pages loaded in a Status view get `?in=teamaicoder` (`addInAppMarker`), including pages reached by links in it; `browser:event` navigate URLs from that view have it stripped (`stripInAppMarker`), so the renderer compares and remembers unmarked URLs.
- Interception is `will-frame-navigate` (links and `GET` forms; main frame only acts, subframes are dropped) plus `setWindowOpenHandler` (`target=_blank`). The page never navigates away.
- `teamaicoder://terminal?project=<slug>&prompt=<text>`: main looks the slug up in prefs on disk (unknown → inline error) and sends `home:event { type: 'terminal', cwd: root, command }`; the renderer opens a Chat + Preview tab in that section with `command` typed into the new shell and focuses it. `command` is `claudeCommand(prompt)`: `claude '<prompt>'` single-quote escaped, control characters → spaces, capped at 4000 chars; empty prompt → `claude`.
- `teamaicoder://action?payload=<JSON object>`: runs `sectionHome[section].actionCommand` (from prefs on disk) with `runShell` (`$SHELL -lc`, cwd home, 60 s, one at a time per section), payload JSON on stdin (max 64 KB, must parse as an object). Events: `action-start`, then `action-done { message: last stdout line }` (renderer shows it in `.home-note` and forces a refresh, bypassing the throttle) or `action-failed { message: stderr tail }` (the `.home-error` box). After success, `payload.followup = { project, prompt }` runs the terminal action. Refusals send `error`.
- Pure helpers in `main/handlers.js`: `isAppUrl`, `parseAppUrl`, `cleanPrompt`, `claudeCommand`, `validateTerminalRequest`, `parseActionPayload`, `actionFollowup`, `lastLine`, `addInAppMarker`, `stripInAppMarker`.

**New-version notice** (`main/update-check.js`, wired in `main.js`, `initUpdateNote` in `renderer/app.js`)
- Off by default. *Help ▸ Check for New Versions* (menu id `update-check-auto`, a checkbox) turns it on. Its state, `{ enabled, lastAt, dismissed }`, is in `userData/update-check.json`, not prefs, because the renderer rewrites the whole prefs file.
- When on, after the window loads and at most once a day, main `net.fetch`es GitHub's `releases/latest` with `credentials: 'omit'` and `User-Agent: TeamAICoder`, a 10 s timeout, and no other headers. `updateOffer` accepts only a newer, non-draft, non-prerelease tag whose `html_url` is https on github.com; `update:available { version, url }` shows the note, `update:open` opens that URL, `update:dismiss` hides it until a later version. Every failure is silent.
- Test mode checks only when `TAC_UPDATE_URL` is set (a stub server).
**GitHub sign-in** (`main/github-auth.js`, wired in `main.js`, UI in `renderer/github.js`)
- OAuth device flow with the public client ID from `package.json` `teamaicoder.githubClientId` (or `TAC_GITHUB_CLIENT_ID`); no client secret ships. With no client ID the top-bar button is hidden (it still shows for a token saved by another build, so it can be signed out). No scopes are requested yet.
- The token stays in main: `safeStorage`-encrypted in `userData/github-token.bin` (mode 0600), kept in memory only when Linux has no secret service (`basic_text` backend). It never goes to the renderer, prefs, logs or PTY environments. The renderer sees `github:status` `{ configured, signedIn, account, pending, persistent }`.
- A `/user` 401 at launch clears the token (revoked on GitHub). Other failures keep it and show "offline".
- Test mode honours `TAC_GITHUB_URL` / `TAC_GITHUB_API_URL` (a stub server) and swaps `safeStorage` for a stand-in, so tests never reach GitHub or the real keychain.

**Vendor assets** (`renderer/vendor/`)
- Copied by `npm run setup` from `node_modules`. Never edit these files directly.
- `codemirror.js` + `codemirror.css` — base CodeMirror 5 library.
- `cm-simple.js` — CodeMirror `addon/mode/simple` addon, required by the Rust syntax mode (`cm-modes/rust.js`). Must be loaded before `cm-modes/rust.js` in `index.html`.
- `cm-modes/*.js` — language syntax modes (javascript, python, yaml, shell, css, xml, htmlmixed, clike, go, ruby, rust, toml).
- `xterm.js`, `xterm-addon-fit.js`, `xterm.css` — xterm.js terminal emulator.
- `toastui-editor.js`, `toastui-editor.css`, `easymde.min.js`, `easymde.min.css` — rich text / WYSIWYG markdown editors.

**Tests**

*Unit tests* (`tests/ipc-handlers.test.js`)
- Run with `npm test`. Jest, no Electron. Imports `main/handlers.js` directly; injects mock `nodePty`/`ptys`. No file system mocking — uses `os.tmpdir()` for real I/O.

*Leak scan* (`scripts/leak-scan.js`, tests in `tests/leak-scan.test.js`)
- `npm run scan:leaks`; the `security` CI job runs it on every PR (ubuntu-latest, no secrets). Pattern rules (`RULES`): tailnet host/IP, home paths (placeholder names allowed), AWS account IDs in ARNs/ECR hosts, AWS keys, Apple team IDs, GitHub tokens, API keys, private keys; plus private planning files. `LEAK_SCAN_DENY_FILE` adds exact strings from a list kept outside the repo (matches are reported as `(hidden)`). A line ending in `leak-scan:allow` is exempt; the unit tests use it for their samples, and one test scans the whole repo.

*UI tests* (`tests/ui/`)
- Run with `npm run test:ui`. Uses Playwright's `@playwright/test` + `_electron` launcher to drive the real Electron app.
- The app runs with `NODE_ENV=test`, which disables the visible window (`show: false`), electron-reload, DevTools, and the single-instance lock. Playwright connects via CDP so no window ever appears on screen — tests can run without stealing focus.
- On Linux (Xvfb) the test window is instead shown off-screen at (-4000, -4000) with `showInactive()`. Chromium throttles a hidden window to about one animation frame a second, and Playwright waits for two frames before every click, so with `show: false` each click took about 2 s.
- `tests/ui/helpers/app.js` provides shared helpers:
  - `launchApp({ userData })` — launches the app with its own temp `userData` dir (so tests never touch real preferences) and waits for `init() complete`. Pass the returned `userData` back in to relaunch against the same preferences and sessions.
  - `clickTabAddItem(win, itemText)` — hovers the `+` button and clicks a dropdown item (`'New File'`, `'New Browser'`, `'New Terminal'` or `'New Chat + Preview'`).
  - `makeTempDir()` — creates a temp directory with `hello.md`, `data.json`, `script.js`, and `subdir/nested.md`. Returns `{ dir, cleanup }`.
  - `navigateSidebarTo(win, dir)` — calls `window._testNavigateTo(dir)` in the renderer to navigate the sidebar without a native dialog.
- `window._testNavigateTo(dir)` is defined at the bottom of `renderer/app.js` and sets `state.rootDir` then calls `navigateTo(dir)`.
- Test files by feature area:
  - `tab-add-menu.test.js` — `+` button, hover dropdown, New File, New Browser tab, navigation, close
  - `top-nav.test.js` — top nav tabs, section switching, active state, FBS init on first visit, tooltips and the divider before Issues, each section's intro (heading, not-built line, text only) hidden while a tab is open
  - `sidebar.test.js` — file list, folder navigation, go-up, toolbar buttons, starring
  - `file-tabs.test.js` — opening files, deduplication, tab switching, close, empty state
  - `terminal.test.js` — terminal tab open via folder hover action, xterm canvas, close
  - `markdown.test.js` — preview rendering, edit/preview toggle
  - `workbench.test.js` — Workbench tab: set/clear the URL from the menu, persistent session across restarts, external links open in the system browser, unreachable-URL error
  - `open-file.test.js` — files opened from Finder (macOS `open-file`): open rendered in Build, switch section, reuse the tab
  - `preview.test.js` — browser tabs and the Chat + Preview split: sign-in cookie persists across restarts, Chrome user agent, sign-in popups on the same session, new-tab links, back/forward, divider drag and saved ratio, section switching
  - `session.test.js` — session restore (tabs in Build and a section, active section and tab, terminal cwd, missing files skipped, `claude --continue` resume via a stand-in `claude`) and pages opened from terminals (Python `webbrowser` in a split lands in its preview, `$BROWSER` in a terminal tab opens a tab after it, a section's bottom terminal)
  - `section-home.test.js` — status board: pinned Status tab first in Plan & Track, background refresh and 2-minute throttle, Refresh, file links inside the page (with the `?in=teamaicoder` marker), All/This project toggle, inline errors, the set-up dialog, kept first and not duplicated after a relaunch, cleared from the menu
  - `board-actions.test.js` — `teamaicoder://` links and forms on a board (stand-in `claude` on PATH, an action script recording stdin): terminal link opens a split at the project root with the quoted prompt, empty prompt, unknown slug error, action payload on stdin with success note and forced refresh, GET form and `target=_blank` actions, failing action stderr, followup terminal, missing action command, links ignored in an ordinary browser tab
  - `issues.test.js` — Issues: empty states (no project, no board), the board dialog (invalid address, non-GitHub hint), the board shown in the section's host on the preview session, one board per app, hidden when leaving and not reloaded on return, removing a board, the shared sign-in cookie, boards, chosen app and the open section kept across restarts
  - `security.test.js` — the main window is sandboxed and isolated with no Node in the page; a hostile README (iframe, object, embed, onerror, javascript: link, form, style, svg, id/name clobbering) runs and frames nothing while ordinary Markdown still renders; a frame injected past the filter is blocked; the window can't be navigated to a file; no popups (links in an HTML preview and `window.open`), web links go to the system browser; HTML previews still load, without scripts
  - `first-run.test.js` — Chat + Preview help line with Start Claude here (starts a stand-in `claude`), gone by itself once claude runs; dot-folders hidden until View ▸ Show Hidden Files, remembered across a relaunch
  - `issues-chat.test.js` — Chat in Issues (stand-in `claude` recording its folder and arguments): starts beside the board in the app's folder with the rules and brief, the board narrows and gets its width back on close, switching app asks before restarting the chat
  - `update-notice.test.js` — the new-version notice against a stub releases API: off by default (no request), turned on from the menu shows the link with no cookies sent, Download opens the release page, × hides that version across a relaunch and a later one shows, once a day, silent on same version / 500 / no answer, turning it off hides it
  - `help-menu.test.js` — Help menu: guide, troubleshooting and Report a Problem open in the system browser; About off macOS
  - `github-signin.test.js` — GitHub sign-in against a stub server: not set up without a client ID, device code shown and copied, account after approval and after a relaunch, token kept out of the page and prefs, sign out and the revoke page, a revoked token signs out at launch, cancel stops polling, declining on GitHub
  - `odd-paths.test.js` — a project folder named with spaces, accents, `#`, `%`, `&` and quotes: file list, Markdown and HTML previews with images, and a terminal there
  - `resume.test.js` — per-terminal resume with a stand-in `claude` that writes Claude Code's per-process record: two Claude terminals in one folder each resume their own conversation; Start Claude here names the conversation and a relaunch resumes it
  - `markdown-images.test.js` — relative images in Markdown load from the file's folder
  - `preview-remote.test.js` — an HTML preview makes no web request (stub site counting requests) until Load remote content; the bar says the author can see it was opened; a fresh preview is blocked again
  - `clear-browser-data.test.js` — View ▸ Clear Browser Data…: asks first and says what it clears; Cancel keeps everything; Clear empties the preview session's cookies and site data (made-up data from a stub site) and leaves the Workbench session
  - `projects.test.js` — projects: import a fixture portfolio, the switcher with phase/health chips, choosing a project (Build repo list, missing repos greyed, sections at the project folder), Add Project Folder (folder name beside a differing title, Added/Updated note), Re-import from the menu, active project kept across restarts, each section opening at its conventional folder (Promote at `marketing/`); apps from `teamaicoder.json` (multi-path app heading, monorepo slice, missing folder greyed, Edit apps), Define apps creates the file, outside edits and a broken file show straight away
