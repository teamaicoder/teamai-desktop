'use strict';

const { app, BrowserWindow, ipcMain, dialog, Menu, MenuItem, clipboard, shell, session, WebContentsView, safeStorage, net: electronNet } = require('electron');
const path = require('path');
const fs = require('fs');
const {
  listDir, readFile, writeFile,
  renameEntry, deleteEntry, mkdirEntry, touchEntry,
  loadPrefs, savePrefs, normalizeWorkbenchUrl,
  chromeUserAgent, windowOpenTarget,
  FIREFOX_SIGN_IN_URLS, signInRequestHeaders,
  importProjects, addFolderProject, loadProjectApps, createAppsFile, sectionStartFolders,
  parseOpenRequest,
  HOME_SECTIONS, parseRenderedPage, fillProjectCommand, outputTail,
  isAppUrl, parseAppUrl, claudeCommand, actionFollowup, lastLine, addInAppMarker, stripInAppMarker,
  gitBranch, claudeSessionOf,
  ptySpawn, ptyWrite, ptyResize, ptyKill,
} = require('./main/handlers');
const { applyPtyInfo, isClaudeCommand, parseLsofCwd } = require('./renderer/session');
const { fileRequestAllowed, appScriptAllowed, permissionAllowed, statusPageTrusted } = require('./main/web-guards');
const { chatAgentCommand, writeChatFiles, chatFolderAllowed } = require('./main/chat-agent');
const updateCheck = require('./main/update-check');
const githubAuth = require('./main/github-auth');
const net = require('net');
const os = require('os');
const { execFile, execFileSync } = require('child_process');

console.log('[main] starting, electron', process.versions.electron, 'node', process.versions.node);

const IS_TEST = process.env.NODE_ENV === 'test';
const TEST_OFFSCREEN = IS_TEST && process.platform === 'linux';

// Tests point userData at a temp dir so they never touch real preferences or sessions
if (IS_TEST && process.env.TAC_USER_DATA) app.setPath('userData', process.env.TAC_USER_DATA);

// `npm run dev` passes --dev: hot reload and DevTools. `npm start` runs without them.
const IS_DEV = !IS_TEST && !app.isPackaged && process.argv.includes('--dev');

if (IS_DEV) {
  try {
    require('electron-reload')(__dirname, {
      electron: require('electron'),
      hardResetMethod: 'exit',
    });
  } catch { }
}

// Enforce single instance in dev/prod, but not in test (Playwright launches its own instance)
if (!IS_TEST && !app.requestSingleInstanceLock()) {
  app.quit();
}

// ── Opening files from Finder ("Open With", double-click when default) ────────
// macOS sends 'open-file', possibly before the window exists, so paths queue
// until the renderer has finished init() and asks for them.
const pendingOpenFiles = [];
let rendererReady = false;

function openFileInApp(filePath) {
  console.log(`[main] open-file ${filePath}`);
  const win = BrowserWindow.getAllWindows()[0];
  if (!win || !rendererReady) { pendingOpenFiles.push(filePath); return; }
  win.webContents.send('app:open-file', { filePath });
  if (win.isMinimized()) win.restore();
  if (!IS_TEST) win.show();
  win.focus();
}

app.on('open-file', (event, filePath) => {
  event.preventDefault();
  openFileInApp(filePath);
});

ipcMain.handle('app:ready', () => {
  rendererReady = true;
  return pendingOpenFiles.splice(0);
});

let nodePty;
try {
  nodePty = require('node-pty');
  console.log('[main] node-pty loaded OK');
} catch (e) {
  console.warn('[main] node-pty unavailable — terminals disabled:', e.message);
}

let marked;
try {
  ({ marked } = require('marked'));
  console.log('[main] marked loaded OK');
} catch (e) {
  console.error('[main] marked failed to load:', e.message);
}

// ── Window ────────────────────────────────────────────────────────────────────

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 640,
    minHeight: 480,
    title: 'TeamAICoder',
    show: !IS_TEST,   // hidden in test mode — Playwright uses CDP, no visible window needed
    // On Linux (Xvfb), Chromium throttles a hidden window to about one frame a
    // second, and Playwright waits for two frames before every click, so each
    // click took ~2 s. There the test window is shown off-screen, without focus.
    ...(TEST_OFFSCREEN ? { x: -4000, y: -4000 } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,  // renderer JS cannot access Node — the real security boundary
      nodeIntegration: false,
      sandbox: true,            // the preload uses only contextBridge and ipcRenderer; tests/ui/security.test.js checks this
      spellcheck: false,        // the editors and terminals don't need it (see noDictionaryDownload)
    },
  });

  if (TEST_OFFSCREEN) win.showInactive();

  // Pipe renderer console → terminal so errors are visible without opening DevTools manually
  win.webContents.on('console-message', (_, level, message, line, sourceId) => {
    const src = sourceId ? `${path.basename(sourceId)}:${line}` : '';
    const labels = ['[renderer]', '[renderer:info]', '[renderer:warn]', '[renderer:error]'];
    console.log(`${labels[level] ?? '[renderer]'} ${src ? `(${src}) ` : ''}${message}`);
  });

  win.webContents.on('render-process-gone', (_, details) => {
    console.error('[main] render-process-gone:', JSON.stringify(details));
  });
  win.webContents.on('did-fail-load', (_, code, desc, url) => {
    console.error(`[main] did-fail-load code=${code} desc="${desc}" url=${url}`);
  });
  win.webContents.on('preload-error', (_, preloadPath, error) => {
    console.error(`[main] preload-error in ${preloadPath}:`, error);
  });
  win.webContents.on('did-finish-load', () => {
    console.log('[main] renderer finished loading');
    checkForUpdate();
  });

  // Never navigate away from index.html. A web link (such as the install link
  // in Build's intro) opens in the system browser instead.
  win.webContents.on('will-navigate', (e, url) => {
    const indexUrl = `file://${path.join(__dirname, 'renderer', 'index.html')}`;
    if (!url.startsWith(indexUrl)) {
      console.log(`[main] blocked navigation to ${url}`);
      e.preventDefault();
      openExternalIfWeb(url);
    }
  });

  // No frame may load in this window except an HTML file the user opened in a
  // preview tab (preview:allow-frame). Markdown and other file content is
  // shown here too, so this stops a frame reaching window.api.
  // The main window never opens other windows: web links go to the system
  // browser, everything else (including links in an HTML preview) is dropped
  win.webContents.setWindowOpenHandler(({ url }) => {
    console.log(`[main] blocked window.open ${url}`);
    openExternalIfWeb(url);
    return { action: 'deny' };
  });

  win.webContents.on('will-frame-navigate', details => {
    if (details.isMainFrame) return;
    if (!isAllowedPreviewFrame(details.url)) {
      console.log(`[main] blocked frame ${details.url}`);
      details.preventDefault();
    }
  });

  win.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  if (IS_DEV) win.webContents.openDevTools({ mode: 'detach' });
}

// ── Open-in-preview socket ────────────────────────────────────────────────────
// teamai-open (BROWSER in every terminal) sends one JSON line { url, ptyId };
// http(s) and file URLs go to the renderer, which opens them in the preview of
// the tab that owns that terminal. The socket is only reachable by this user.
let openSocketPath = null;

function socketPathFor(dir) {
  const p = path.join(dir, 'tac.sock');
  // Unix socket paths are limited to ~104 bytes on macOS
  return Buffer.byteLength(p) < 100 ? p : path.join(os.tmpdir(), `tac-${process.pid}.sock`);
}

function startOpenSocket() {
  const sockPath = socketPathFor(app.getPath('userData'));
  try { fs.unlinkSync(sockPath); } catch {}
  const server = net.createServer(conn => {
    let buf = '';
    conn.setEncoding('utf8');
    conn.setTimeout(5000, () => conn.destroy());
    conn.on('data', chunk => {
      buf += chunk;
      if (buf.length > 16384) return conn.destroy();
      const nl = buf.indexOf('\n');
      if (nl < 0) return;
      const req = parseOpenRequest(buf.slice(0, nl));
      const win = BrowserWindow.getAllWindows()[0];
      if (!req || !win || !rendererReady) {
        conn.end(JSON.stringify({ ok: false }) + '\n');
        return;
      }
      console.log(`[main] preview:open ${req.url} pty=${req.ptyId}`);
      win.webContents.send('preview:open', req);
      conn.end(JSON.stringify({ ok: true }) + '\n');
    });
    conn.on('error', () => {});
  });
  server.on('error', e => {
    console.warn('[main] open socket error:', e.message);
    openSocketPath = null;  // teamai-open then falls back to the system browser
  });
  // Set before listening so the first terminals already get the path
  openSocketPath = sockPath;
  server.listen(sockPath, () => {
    try { fs.chmodSync(sockPath, 0o600); } catch {}
    console.log('[main] open socket:', sockPath);
  });
  app.on('will-quit', () => {
    try { server.close(); } catch {}
    try { fs.unlinkSync(sockPath); } catch {}
  });
}

// ── GitHub sign-in (device flow) ──────────────────────────────────────────────
// The token stays in main: the renderer only ever sees the account. Tests
// point the flow at a stub server (TAC_GITHUB_URL, TAC_GITHUB_API_URL) and use
// a stand-in for safeStorage, so they never reach GitHub or the real keychain.

const GH_URL = (IS_TEST && process.env.TAC_GITHUB_URL) || githubAuth.GITHUB_URL;
const GH_API_URL = (IS_TEST && process.env.TAC_GITHUB_API_URL) || githubAuth.GITHUB_API_URL;
const GH_CLIENT_ID = githubAuth.githubClientId(require('./package.json'));

const testSafeStorage = {
  isEncryptionAvailable: () => true,
  getSelectedStorageBackend: () => 'test',
  encryptString: s => Buffer.from(`test:${s}`),
  decryptString: b => b.toString().replace(/^test:/, ''),
};

let ghStore;
function githubStore() {
  // safeStorage can only be used once the app is ready
  if (!ghStore) {
    ghStore = githubAuth.createTokenStore({
      safeStorage: IS_TEST ? testSafeStorage : safeStorage,
      file: path.join(app.getPath('userData'), 'github-token.bin'),
    });
  }
  return ghStore;
}

const ghFetch = (url, opts) => electronNet.fetch(url, opts);
let ghAccount = null;     // { login, name, htmlUrl } once checked this run
let ghPending = null;     // { userCode, verificationUri, cancelled }

async function githubStatus() {
  const base = { configured: !!GH_CLIENT_ID, persistent: githubStore().persistent() };
  if (ghPending) return { ...base, signedIn: false, pending: { userCode: ghPending.userCode, verificationUri: ghPending.verificationUri } };
  const token = githubStore().load();
  if (!token) return { ...base, signedIn: false };
  if (!ghAccount) {
    try {
      ghAccount = await githubAuth.fetchAccount({ fetch: ghFetch, token, apiUrl: GH_API_URL, userAgent: `TeamAICoder/${app.getVersion()}` });
    } catch (e) {
      console.warn(`[main] github:status ${e.message}`);
      return { ...base, signedIn: true, account: null, offline: true };
    }
    if (!ghAccount) {
      // GitHub no longer accepts the token (revoked from github.com): forget it
      githubStore().clear();
      return { ...base, signedIn: false, revoked: true };
    }
  }
  return { ...base, signedIn: true, account: ghAccount };
}

ipcMain.handle('github:status', () => githubStatus());

ipcMain.handle('github:sign-in', async () => {
  if (!GH_CLIENT_ID) return { ok: false, message: "GitHub sign-in isn't set up in this build yet." };
  if (ghPending) return { ok: true, userCode: ghPending.userCode, verificationUri: ghPending.verificationUri };
  let code;
  try {
    code = await githubAuth.requestDeviceCode({ fetch: ghFetch, clientId: GH_CLIENT_ID, baseUrl: GH_URL });
  } catch (e) {
    console.warn(`[main] github:sign-in ${e.code || ''} ${e.message}`);
    return { ok: false, message: e instanceof githubAuth.SignInError ? e.message : "Couldn't reach GitHub. Check the connection and try again." };
  }
  const pending = { userCode: code.userCode, verificationUri: code.verificationUri, cancelled: false };
  ghPending = pending;
  githubAuth.pollForToken({
    fetch: ghFetch, clientId: GH_CLIENT_ID, baseUrl: GH_URL,
    deviceCode: code.deviceCode, interval: code.interval, expiresIn: code.expiresIn,
    sleep: ms => new Promise(r => setTimeout(r, ms)),
    isCancelled: () => pending.cancelled,
  }).then(async token => {
    if (pending.cancelled) return;   // cancelled or signed out while GitHub answered
    const saved = githubStore().save(token);
    ghAccount = null;
    ghPending = null;
    console.log(`[main] github: signed in (${saved ? 'keychain' : 'this run only'})`);
    sendToWindows('github:event', { type: 'signed-in', status: await githubStatus() });
  }).catch(e => {
    if (ghPending === pending) ghPending = null;
    if (e.code === 'cancelled') return;
    console.warn(`[main] github: sign-in failed ${e.code || ''}`);
    sendToWindows('github:event', { type: 'error', message: e instanceof githubAuth.SignInError ? e.message : "Couldn't reach GitHub. Check the connection and try again." });
  });
  return { ok: true, userCode: code.userCode, verificationUri: code.verificationUri };
});

// Copy the code and open GitHub's device page in the system browser
ipcMain.handle('github:open-verification', () => {
  if (!ghPending) return false;
  clipboard.writeText(ghPending.userCode);
  shell.openExternal(ghPending.verificationUri);
  return true;
});

ipcMain.handle('github:cancel', () => {
  if (ghPending) ghPending.cancelled = true;
  ghPending = null;
  return true;
});

// Sign out forgets the token here. Revoking it needs the client secret, which
// the app doesn't have, so the renderer offers GitHub's page for that.
ipcMain.handle('github:sign-out', () => {
  // A sign-in still waiting for approval must not complete after this
  if (ghPending) ghPending.cancelled = true;
  ghPending = null;
  githubStore().clear();
  ghAccount = null;
  console.log('[main] github: signed out');
  return { revokeUrl: GH_CLIENT_ID ? githubAuth.revokeUrl(GH_CLIENT_ID) : null };
});

ipcMain.handle('github:open-revoke', () => {
  if (GH_CLIENT_ID) shell.openExternal(githubAuth.revokeUrl(GH_CLIENT_ID));
});

app.whenReady().then(() => {
  app.setAboutPanelOptions({ applicationName: 'TeamAICoder', applicationVersion: app.getVersion(), website: 'https://teamaicoder.com' });
  console.log('[main] app ready, creating window');
  startOpenSocket();
  // The packaged app takes its icon from the bundle; when run from source, set the Dock icon here
  if (process.platform === 'darwin' && !app.isPackaged) app.dock.setIcon(path.join(__dirname, 'build', 'icon.png'));
  addWorkbenchMenu();
  guardAppSession();
  createWindow();
});

// Chromium's own spell checker (Windows and Linux) downloads its dictionaries
// from Google the first time a text box gets focus, a request the user never
// asked for. It's off there; macOS uses the system's spell checker, which
// downloads nothing, so it stays on.
function noDictionaryDownload(ses) {
  if (process.platform === 'darwin') return;
  // Point any download at a local address that answers nothing, then turn it off
  ses.setSpellCheckerDictionaryDownloadURL('http://127.0.0.1:9/');
  ses.setSpellCheckerLanguages([]);
  ses.setSpellCheckerEnabled(false);
}

// Every session refuses permission requests it doesn't need
function denyPermissions(ses) {
  ses.setPermissionRequestHandler((_wc, permission, callback) => {
    const ok = permissionAllowed(permission);
    if (!ok) console.log(`[main] refused permission ${permission}`);
    callback(ok);
  });
  ses.setPermissionCheckHandler((_wc, permission) => permissionAllowed(permission));
}

// The main window's session: only the app's own scripts run in it
function guardAppSession() {
  const ses = session.defaultSession;
  denyPermissions(ses);
  noDictionaryDownload(ses);
  ses.webRequest.onBeforeRequest({ urls: ['<all_urls>'] }, (details, callback) => {
    if (details.url.startsWith('file:')) {
      const cancel = details.resourceType === 'script' && !appScriptAllowed(details.url, __dirname);
      if (cancel) console.log(`[main] blocked script ${details.url}`);
      return callback({ cancel });
    }
    // The main window itself loads nothing from the web. A previewed HTML file
    // may, but only after the user presses Load remote content for it: loading
    // lets the file's author see it was opened. Requests made by main itself
    // (no web contents) aren't affected.
    if (!details.webContents || !/^(https?|wss?):/i.test(details.url)) return callback({});
    const preview = previewPathOfFrame(details.frame);
    if (preview && previewRemoteAllowed.has(preview)) return callback({});
    if (preview && !previewRemoteNotified.has(preview)) {
      previewRemoteNotified.add(preview);
      try { details.webContents.send('preview:remote-blocked', { path: preview }); } catch {}
    }
    console.log(`[main] blocked web request from the main window ${details.url.slice(0, 200)}`);
    callback({ cancel: true });
  });
}

// The previewed HTML file a frame belongs to (itself or an ancestor), or null
function previewPathOfFrame(frame) {
  for (let f = frame; f; f = f.parent) {
    try {
      const u = new URL(f.url);
      if (u.protocol !== 'file:') continue;
      const p = path.resolve(require('url').fileURLToPath(u));
      if (previewFrames.has(p)) return p;
    } catch {}
  }
  return null;
}
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) { rendererReady = false; createWindow(); }
});

// ── Markdown (in main so marked never touches the renderer/preload context) ──

ipcMain.handle('md:render', (_, text) => {
  if (typeof text !== 'string') return '';
  if (!marked) return '';
  return marked.parse(text, { breaks: true });
});

ipcMain.on('app:homedir', event => { event.returnValue = app.getPath('home'); });

// HTML files the user has opened in a preview tab, the only frames the main
// window may load. The preview iframe is sandboxed without scripts.
const previewFrames = new Set();

// Web content for one previewed HTML file: off for every new preview, on only
// while the user has pressed Load remote content for it; never remembered
const previewRemoteAllowed = new Set();
const previewRemoteNotified = new Set();
ipcMain.handle('preview:remote', (_, { path: filePath, allow } = {}) => {
  if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) return false;
  const p = path.resolve(filePath);
  previewRemoteNotified.delete(p);
  if (allow === true) previewRemoteAllowed.add(p);
  else previewRemoteAllowed.delete(p);
  return true;
});

ipcMain.handle('preview:allow-frame', (_, filePath) => {
  if (typeof filePath !== 'string' || !path.isAbsolute(filePath)) return false;
  if (!/\.html?$/i.test(filePath)) return false;
  previewFrames.add(path.resolve(filePath));
  return true;
});

function isAllowedPreviewFrame(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'file:') return false;
    return previewFrames.has(path.resolve(require('url').fileURLToPath(u)));
  } catch {
    return false;
  }
}

// ── File system ───────────────────────────────────────────────────────────────

ipcMain.handle('fs:list', (_, dirPath) => {
  console.log(`[main] fs:list "${dirPath}"`);
  const result = listDir(dirPath);
  console.log(`[main] fs:list → ${result.length} entries`);
  return result;
});

ipcMain.handle('fs:read', (_, filePath) => {
  console.log(`[main] fs:read "${filePath}"`);
  return readFile(filePath);
});

ipcMain.handle('fs:write', (_, { filePath, content }) => {
  console.log(`[main] fs:write "${filePath}" (${content.length} chars)`);
  writeFile(filePath, content);
});

// ── Preferences ───────────────────────────────────────────────────────────────

const prefsPath = path.join(app.getPath('userData'), 'teamaicoder-preferences.json');
console.log('[main] prefs path:', prefsPath);

ipcMain.handle('prefs:load', () => {
  const result = loadPrefs(prefsPath);
  console.log('[main] prefs:load');
  return result;
});

ipcMain.handle('prefs:save', (_, data) => {
  console.log('[main] prefs:save');
  try { savePrefs(prefsPath, data); }
  catch (e) { console.error('[main] prefs:save failed:', e.message); }
});

// ── Projects ──────────────────────────────────────────────────────────────────

// Where project checkouts are looked for when none has been chosen
function defaultWorkspaceRoot() {
  const home = app.getPath('home');
  const workspace = path.join(home, 'workspace');
  return fs.existsSync(workspace) ? workspace : home;
}

// Import projects from a portfolio. With pick (or nothing remembered) the user
// chooses the portfolio folder, and on first import the workspace folder too.
// Returns { portfolioDir, workspaceRoot, projects } or null when cancelled.
ipcMain.handle('projects:import', async (event, { portfolioDir, workspaceRoot, existing, pick } = {}) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (pick || !portfolioDir) {
    const res = await dialog.showOpenDialog(win, {
      title: 'Choose your folder of project files',
      message: 'A folder with one <slug>.md file per project. To add one repo, use Add project folder instead.',
      defaultPath: portfolioDir || defaultWorkspaceRoot(),
      properties: ['openDirectory'],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    portfolioDir = res.filePaths[0];
  }
  if (!workspaceRoot) {
    const res = await dialog.showOpenDialog(win, {
      title: 'Choose your workspace folder',
      message: 'The folder your project checkouts live under',
      defaultPath: defaultWorkspaceRoot(),
      properties: ['openDirectory'],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    workspaceRoot = res.filePaths[0];
  }
  let projects;
  try {
    projects = importProjects({ portfolioDir, workspaceRoot, existing });
  } catch (e) {
    console.warn(`[main] projects:import refused: ${e.message}`);
    if (process.env.NODE_ENV !== 'test') {
      await dialog.showMessageBox(win, { type: 'warning', message: 'No projects imported', detail: e.message });
    }
    return { error: e.message };
  }
  console.log(`[main] projects:import ${projects.length} projects from ${portfolioDir}`);
  return { portfolioDir, workspaceRoot, projects };
});

// Add one folder as a project (for a repo that isn't in the portfolio).
// With dir given (tests), no dialog is shown.
ipcMain.handle('projects:add-folder', async (event, { existing, dir } = {}) => {
  if (!dir) {
    const win = BrowserWindow.fromWebContents(event.sender);
    const res = await dialog.showOpenDialog(win, {
      title: 'Add a project folder',
      message: 'A project folder: a repo, or a folder of repos',
      defaultPath: defaultWorkspaceRoot(),
      properties: ['openDirectory'],
    });
    if (res.canceled || !res.filePaths[0]) return null;
    dir = res.filePaths[0];
  }
  const result = addFolderProject(existing, dir);
  console.log(`[main] projects:add-folder ${result.project.slug} from ${dir}`);
  return result;
});

// A project's apps (teamaicoder.json in its folder, else one per repo). The
// project is looked up in prefs on disk by slug, so the renderer can't point
// this at an arbitrary folder.
ipcMain.handle('projects:apps', (event, { slug } = {}) => {
  const project = loadPrefs(prefsPath).projects.find(p => p.slug === slug);
  const result = project ? loadProjectApps(project) : null;
  watchAppsFile(result && result.file);
  return result;
});

// Watch the active project's teamaicoder.json (polled, so it also sees the file
// being created or deleted) and tell the renderer when it changes, whether it
// was edited in the app or elsewhere.
let watchedAppsFile = null;
function onAppsFileChange() { sendToWindows('projects:apps-changed', {}); }
app.on('will-quit', () => watchAppsFile(null));
function watchAppsFile(file) {
  if (file === watchedAppsFile) return;
  if (watchedAppsFile) fs.unwatchFile(watchedAppsFile, onAppsFileChange);
  watchedAppsFile = file || null;
  if (watchedAppsFile) fs.watchFile(watchedAppsFile, { interval: IS_TEST ? 300 : 2000 }, onAppsFileChange);
}

// Where each section opens for a project (its conventional sub-folder, else
// the project folder). Looked up by slug in prefs on disk.
// The Issues chat agent for one app: its folder and the command that starts
// Claude Code there. Built from prefs on disk, never from page content.
// → { ok: true, cwd, command } or { ok: false, error }
ipcMain.handle('issues:chat-command', (event, { slug, app: appName, session = null, resume = false } = {}) => {
  const prefs = loadPrefs(prefsPath);
  const project = prefs.projects.find(p => p.slug === slug);
  if (!project) return { ok: false, error: 'Choose a project first.' };
  const entry = loadProjectApps(project).apps.find(a => a.name === appName);
  const folder = entry && entry.paths.find(p => p.exists);
  if (!folder) return { ok: false, error: `${appName} has no folder on this computer, so the chat has nowhere to start.` };
  if (!chatFolderAllowed(folder.path, project.root)) {
    return { ok: false, error: `${appName}'s folder is outside the project's folder (or is your home folder), so the chat won't start there. Check teamaicoder.json.` };
  }
  const repos = (project.repos || []).map(r => r.repo).filter(r => typeof r === 'string' && r.includes('/'));
  const own = repos.filter(r => r.split('/')[1] === appName);
  const boardUrl = (prefs.issueBoards[slug] || {})[appName] || null;
  // This start's rules and brief, written afresh in the app's data folder
  const rulesDir = path.join(app.getPath('userData'), 'chat', require('crypto').createHash('sha256').update(`${slug}\0${appName}`).digest('hex').slice(0, 16));
  let files;
  try {
    files = writeChatFiles(rulesDir, { project: project.title || slug, app: appName, repos: own.length ? own : repos, boardUrl });
  } catch (e) {
    console.error('[main] issues:chat-command could not write the chat rules:', e.message);
    return { ok: false, error: "Couldn't prepare the chat's rules, so it wasn't started." };
  }
  const command = chatAgentCommand({ ...files, sessionId: session, resume: resume === true });
  console.log(`[main] issues:chat-command ${slug}/${appName} cwd="${folder.path}"`);
  return { ok: true, cwd: folder.path, command };
});

ipcMain.handle('projects:section-folders', (event, { slug } = {}) => {
  const project = loadPrefs(prefsPath).projects.find(p => p.slug === slug);
  return project && project.root ? sectionStartFolders(project.root) : null;
});

// Write a starting teamaicoder.json (the default apps) in the project folder.
// Never overwrites one that exists.
ipcMain.handle('projects:create-apps-file', (event, { slug } = {}) => {
  const project = loadPrefs(prefsPath).projects.find(p => p.slug === slug);
  if (!project) return { error: `Unknown project "${String(slug).slice(0, 80)}".` };
  try {
    const file = createAppsFile(project);
    console.log(`[main] projects:create-apps-file ${file}`);
    return { file, ...loadProjectApps(project) };
  } catch (e) {
    return { error: e.code === 'EEXIST' ? 'This project already has a teamaicoder.json.' : e.message };
  }
});

// ── Section home: status board refresh ────────────────────────────────────────
// Runs a section's configured refresh command (from prefs on disk, never from
// the renderer) in the user's login shell. One run at a time per section/mode/
// project: a second request while one runs gets the same result.
const HOME_TIMEOUT_MS = 90 * 1000;
const homeRuns = new Map();

// Run a command in the user's login shell. input, when given, is written to
// its stdin (which is otherwise closed at once).
function runShell(command, cwd, { input = '', timeout = HOME_TIMEOUT_MS } = {}) {
  const shell = process.env.SHELL || '/bin/sh';
  return new Promise(resolve => {
    const child = execFile(shell, ['-lc', command], { cwd, timeout, maxBuffer: 4 * 1024 * 1024, encoding: 'utf8' },
      (err, stdout, stderr) => resolve({
        code: err ? (typeof err.code === 'number' ? err.code : 1) : 0,
        timedOut: !!(err && err.killed),
        stdout: stdout || '', stderr: stderr || '',
      }));
    child.stdin.on('error', () => {});   // the command may exit without reading it
    child.stdin.end(input);
  });
}

async function refreshHome(section, mode, root) {
  const cfg = loadPrefs(prefsPath).sectionHome[section];
  if (!cfg) return { ok: false, error: 'No status board is set for this section.' };
  const project = mode === 'project';
  const command = project ? (cfg.projectRefresh && root ? fillProjectCommand(cfg.projectRefresh, root) : null) : cfg.refresh;
  if (project && !command) return { ok: false, error: cfg.projectRefresh ? 'No active project.' : 'No project command is set.' };
  if (!command) return { ok: !!cfg.page, url: cfg.page, error: cfg.page ? null : 'No page is set.' };

  const cwd = project ? root : os.homedir();
  console.log(`[main] home:refresh ${section}/${mode} cwd="${cwd}"`);
  const res = await runShell(command, fs.existsSync(cwd) ? cwd : os.homedir());
  if (res.timedOut) return { ok: false, error: `The refresh command timed out after ${HOME_TIMEOUT_MS / 1000} s.` };
  if (res.code !== 0) return { ok: false, error: outputTail(res.stderr) || outputTail(res.stdout) || `The refresh command failed (exit ${res.code}).` };
  const url = project ? parseRenderedPage(res.stdout) : (cfg.page || parseRenderedPage(res.stdout));
  if (!url) return { ok: false, error: 'The command finished but didn\'t print the path of the page it wrote.' };
  return { ok: true, url, error: null };
}

ipcMain.handle('home:refresh', (_, { section, mode, root } = {}) => {
  const key = `${section}:${mode}:${root || ''}`;
  if (homeRuns.has(key)) return homeRuns.get(key);
  const run = refreshHome(section, mode, root)
    .catch(e => ({ ok: false, error: e.message }))
    .finally(() => homeRuns.delete(key));
  homeRuns.set(key, run);
  return run;
});

// ── Board actions: teamaicoder:// links in a Status tab ───────────────────────
// Only a Status tab's view acts on these (see handleAppUrl); every other view
// drops them. The terminal link opens a Chat + Preview tab in the section at
// the project's folder running `claude <prompt>`. The action link runs the
// section's actionCommand (from prefs on disk) with the payload on stdin.
const ACTION_TIMEOUT_MS = 60 * 1000;
const actionRuns = new Set();   // sections with an action running

function homeEvent(section, type, payload = {}) {
  sendToWindows('home:event', { section, type, ...payload });
}

// Open a terminal for a validated { project, prompt } request
function openBoardTerminal(section, { project, prompt }) {
  const p = loadPrefs(prefsPath).projects.find(x => x.slug === project);
  if (!p) return homeEvent(section, 'error', { message: `Unknown project "${project}". Import it from the Projects menu first.` });
  if (!p.root || !fs.existsSync(p.root)) return homeEvent(section, 'error', { message: `Project "${project}" has no folder on this computer.` });
  console.log(`[main] board terminal ${section} project=${project}`);
  homeEvent(section, 'terminal', { cwd: p.root, command: claudeCommand(prompt), project, title: p.title || project });
}

async function runBoardAction(section, { payload, json }) {
  const cfg = loadPrefs(prefsPath).sectionHome[section];
  if (!cfg || !cfg.actionCommand) {
    return homeEvent(section, 'error', { message: 'No action command is set for this status board. Set one with Set Status Board….' });
  }
  if (actionRuns.has(section)) return homeEvent(section, 'error', { message: 'An action is already running for this board.' });
  const followup = actionFollowup(payload);
  if (followup && !followup.ok) return homeEvent(section, 'error', { message: followup.error });
  actionRuns.add(section);
  homeEvent(section, 'action-start');
  console.log(`[main] board action ${section} (${json.length} bytes)`);
  let res;
  try {
    res = await runShell(cfg.actionCommand, os.homedir(), { input: json, timeout: ACTION_TIMEOUT_MS });
  } finally {
    actionRuns.delete(section);
  }
  if (res.timedOut) return homeEvent(section, 'action-failed', { message: `The action command timed out after ${ACTION_TIMEOUT_MS / 1000} s.` });
  if (res.code !== 0) {
    return homeEvent(section, 'action-failed', {
      message: outputTail(res.stderr) || outputTail(res.stdout) || `The action command failed (exit ${res.code}).`,
    });
  }
  homeEvent(section, 'action-done', { message: lastLine(res.stdout) || 'Done.' });
  if (followup) openBoardTerminal(section, followup);
}

// A teamaicoder:// URL from a preview view. Returns true when it was one (the
// caller then stops the navigation or popup). Acted on only for Status views.
function handleAppUrl(url, homeSection) {
  if (!isAppUrl(url)) return false;
  if (!homeSection) {
    console.log('[main] ignored teamaicoder:// link outside a Status tab');
    return true;
  }
  const req = parseAppUrl(url);
  if (!req.ok) homeEvent(homeSection, 'error', { message: req.error });
  else if (req.kind === 'terminal') openBoardTerminal(homeSection, req);
  else runBoardAction(homeSection, req).catch(e => homeEvent(homeSection, 'action-failed', { message: e.message }));
  return true;
}

// ── Git ───────────────────────────────────────────────────────────────────────

ipcMain.handle('git:branch', async (_, dirPath) => {
  const branch = await gitBranch(dirPath);
  if (branch) console.log(`[main] git:branch "${dirPath}" → ${branch}`);
  return branch;
});

// ── Dialog ────────────────────────────────────────────────────────────────────

ipcMain.handle('dialog:openFolder', async (_, { defaultPath }) => {
  console.log(`[main] dialog:openFolder defaultPath="${defaultPath}"`);
  const result = await dialog.showOpenDialog({ defaultPath, properties: ['openDirectory'] });
  const picked = result.canceled ? null : result.filePaths[0];
  console.log(`[main] dialog:openFolder → ${picked ?? 'cancelled'}`);
  return picked;
});

ipcMain.handle('dialog:openFile', async (_, { defaultPath }) => {
  console.log(`[main] dialog:openFile defaultPath="${defaultPath}"`);
  const result = await dialog.showOpenDialog({ defaultPath, properties: ['openFile'] });
  const picked = result.canceled ? null : result.filePaths[0];
  console.log(`[main] dialog:openFile → ${picked ?? 'cancelled'}`);
  return picked;
});

// ── File management ───────────────────────────────────────────────────────────

ipcMain.handle('fs:exists', (_, p) => {
  try { const st = fs.statSync(p); return { exists: true, isDir: st.isDirectory() }; }
  catch { return { exists: false, isDir: false }; }
});

ipcMain.handle('fs:rename', (_, { oldPath, newPath }) => {
  console.log(`[main] fs:rename "${oldPath}" → "${newPath}"`);
  renameEntry(oldPath, newPath);
});

ipcMain.handle('fs:delete', async (event, { entryPath, isDir }) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const name = path.basename(entryPath);
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning',
    buttons: ['Delete', 'Cancel'],
    defaultId: 1,
    cancelId: 1,
    message: `Delete "${name}"?`,
    detail: isDir
      ? 'This folder and all its contents will be permanently deleted.'
      : 'This file will be permanently deleted.',
  });
  if (response !== 0) return { deleted: false };
  try {
    deleteEntry(entryPath);
    console.log(`[main] fs:delete "${entryPath}"`);
    return { deleted: true };
  } catch (e) {
    console.error('[main] fs:delete failed:', e.message);
    await dialog.showErrorBox('Delete failed', e.message);
    return { deleted: false };
  }
});

ipcMain.handle('fs:mkdir', (_, { dirPath }) => {
  console.log(`[main] fs:mkdir "${dirPath}"`);
  mkdirEntry(dirPath);
});

ipcMain.handle('fs:touch', (_, { filePath }) => {
  console.log(`[main] fs:touch "${filePath}"`);
  try { touchEntry(filePath); } catch (e) {
    // File already exists — still OK, just don't overwrite
    if (e.code !== 'EEXIST') throw e;
  }
});

// ── Context menu ──────────────────────────────────────────────────────────────

ipcMain.on('ctx:show', async (event, { path: entryPath, isDir, section }) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  const name = path.basename(entryPath);
  const send = (action) => { try { event.sender.send('ctx:action', { ...action, section }); } catch { } };

  const template = [];

  if (isDir) {
    template.push(
      { label: 'New File', click: () => send({ type: 'new-file', parentDir: entryPath }) },
      { label: 'New Folder', click: () => send({ type: 'new-folder', parentDir: entryPath }) },
      { type: 'separator' },
    );
  }

  template.push(
    { label: 'Rename', click: () => send({ type: 'rename', path: entryPath, isDir }) },
    { label: 'Copy Path', click: () => clipboard.writeText(entryPath) },
    {
      label: 'Move To…', click: async () => {
        const res = await dialog.showOpenDialog(win, { properties: ['openDirectory'], title: 'Move to folder' });
        if (res.canceled) return;
        const dest = path.join(res.filePaths[0], name);
        try { fs.renameSync(entryPath, dest); send({ type: 'refresh' }); }
        catch (e) { dialog.showErrorBox('Move failed', e.message); }
      },
    },
    { type: 'separator' },
    {
      label: 'Delete', click: async () => {
        const { response } = await dialog.showMessageBox(win, {
          type: 'warning', buttons: ['Delete', 'Cancel'], defaultId: 1, cancelId: 1,
          message: `Delete "${name}"?`,
          detail: isDir ? 'This folder and all its contents will be permanently deleted.' : 'This file will be permanently deleted.',
        });
        if (response !== 0) return;
        try { deleteEntry(entryPath); send({ type: 'refresh' }); }
        catch (e) { dialog.showErrorBox('Delete failed', e.message); }
      },
    },
  );

  Menu.buildFromTemplate(template).popup({ window: win });
});

// ── File watching (for auto-reload in Ideas) ──────────────────────────────────

const fileWatchers = new Map(); // filePath → { watcher, sender }

ipcMain.handle('fs:watch', (event, filePath) => {
  if (fileWatchers.has(filePath)) return;
  let debounce;
  let watcher;
  try {
    watcher = fs.watch(filePath, () => {
      clearTimeout(debounce);
      debounce = setTimeout(() => {
        try { event.sender.send('fs:changed', { filePath }); } catch { }
      }, 300);
    });
  } catch (e) {
    console.warn(`[main] fs:watch failed for "${filePath}":`, e.message);
    return;
  }
  fileWatchers.set(filePath, { watcher, debounce });
  console.log(`[main] fs:watch watching "${filePath}"`);
});

ipcMain.handle('fs:unwatch', (_, filePath) => {
  const entry = fileWatchers.get(filePath);
  if (!entry) return;
  clearTimeout(entry.debounce);
  try { entry.watcher.close(); } catch { }
  fileWatchers.delete(filePath);
  console.log(`[main] fs:unwatch stopped watching "${filePath}"`);
});

// ── PTY ───────────────────────────────────────────────────────────────────────

const ptys = new Map();
let ptySeq = 0;

// Every terminal can open pages in the app's preview: BROWSER points at the
// teamai-open helper, which reaches the socket below (see CLAUDE.md).
function teamaiOpenPath() {
  const p = path.join(__dirname, 'scripts', 'teamai-open');
  return app.isPackaged ? p.replace(`app.asar${path.sep}`, `app.asar.unpacked${path.sep}`) : p;
}

function terminalEnv(ptyId) {
  const env = {
    BROWSER: teamaiOpenPath(),
    TEAMAICODER_PTY_ID: String(ptyId),
    TEAMAICODER_NODE: process.execPath,
  };
  if (openSocketPath) env.TEAMAICODER_SOCKET = openSocketPath;
  return env;
}

ipcMain.handle('pty:spawn', (event, { cwd }) => {
  // Fall back to homedir if the requested cwd no longer exists (e.g. cleaned-up temp dirs)
  const actualCwd = (cwd && fs.existsSync(cwd)) ? cwd : os.homedir();
  if (actualCwd !== cwd) console.warn(`[main] pty:spawn cwd="${cwd}" not found, using homedir`);
  console.log(`[main] pty:spawn cwd="${actualCwd}"`);
  const seq = ++ptySeq;
  const id = ptySpawn(
    nodePty, ptys, seq, { cwd: actualCwd, env: terminalEnv(seq) },
    (id, data) => { try { event.sender.send('pty:data', { id, data }); } catch { } },
    (id)       => {
      console.log(`[main] pty:exit id=${id}`);
      try { event.sender.send('pty:exit', { id }); } catch { }
    },
  );
  console.log(`[main] pty:spawn → id=${id}`);
  return id;
});

ipcMain.on('pty:write',  (_, { id, data })        => ptyWrite(ptys, id, data));
ipcMain.on('pty:resize', (_, { id, cols, rows })   => {
  console.log(`[main] pty:resize id=${id} ${cols}x${rows}`);
  ptyResize(ptys, id, cols, rows);
});
ipcMain.on('pty:kill',   (_, { id })               => {
  console.log(`[main] pty:kill id=${id}`);
  ptyKill(ptys, id);
});

// A terminal's current folder and whether Claude Code is its foreground
// process, read from the shell's pid (ps / lsof). Used to save the session.
function runAsync(cmd, args) {
  return new Promise(resolve => {
    execFile(cmd, args, { encoding: 'utf8', timeout: 1500 }, (err, out) => resolve(err ? '' : out));
  });
}
function runSync(cmd, args) {
  try { return execFileSync(cmd, args, { encoding: 'utf8', timeout: 1500 }); } catch { return ''; }
}
function cwdOf(pid, out) {
  if (process.platform === 'linux') {
    try { return fs.readlinkSync(`/proc/${pid}/cwd`); } catch { return null; }
  }
  return parseLsofCwd(out);
}
// A terminal running claude: which conversation, from Claude Code's own record
function withClaudeSession(info, fgPid) {
  if (!info.claude) return info;
  const id = claudeSessionOf(fgPid, info.cwd);
  return id ? { ...info, claudeSession: id } : info;
}

async function ptyInfo(pty) {
  const pid = pty.pid;
  const tpgid = parseInt((await runAsync('ps', ['-o', 'tpgid=', '-p', String(pid)])).trim(), 10);
  const fg = tpgid > 0 && tpgid !== pid ? await runAsync('ps', ['-o', 'args=', '-p', String(tpgid)]) : '';
  const lsof = process.platform === 'linux' ? '' : await runAsync('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn']);
  return withClaudeSession({ cwd: cwdOf(pid, lsof), claude: isClaudeCommand(fg) }, tpgid);
}
function ptyInfoSync(pty) {
  const pid = pty.pid;
  const tpgid = parseInt(runSync('ps', ['-o', 'tpgid=', '-p', String(pid)]).trim(), 10);
  const fg = tpgid > 0 && tpgid !== pid ? runSync('ps', ['-o', 'args=', '-p', String(tpgid)]) : '';
  const lsof = process.platform === 'linux' ? '' : runSync('lsof', ['-a', '-p', String(pid), '-d', 'cwd', '-Fn']);
  return withClaudeSession({ cwd: cwdOf(pid, lsof), claude: isClaudeCommand(fg) }, tpgid);
}

ipcMain.handle('pty:info', async (_, ids) => {
  const out = {};
  await Promise.all((Array.isArray(ids) ? ids : []).map(async id => {
    const pty = ptys.get(String(id));
    if (pty) out[id] = await ptyInfo(pty);
  }));
  return out;
});

// On quit, refresh the saved session's terminals from the live shells, so a
// `claude` still running at quit is resumed next launch.
let sessionFinalised = false;
app.on('before-quit', () => {
  if (sessionFinalised) return;
  sessionFinalised = true;
  try {
    if (!fs.existsSync(prefsPath)) return;
    const data = JSON.parse(fs.readFileSync(prefsPath, 'utf8'));
    if (!data.session) return;
    const info = {};
    for (const sec of Object.values(data.session.sections || {})) {
      for (const e of sec.tabs || []) {
        const pty = e.ptyId != null && ptys.get(String(e.ptyId));
        if (pty) info[e.ptyId] = ptyInfoSync(pty);
      }
    }
    applyPtyInfo(data.session, info);
    savePrefs(prefsPath, data);
  } catch (e) {
    console.warn('[main] session refresh on quit failed:', e.message);
  }
});

// ── Browser (WebContentsView) ─────────────────────────────────────────────────

// Every preview tab shares one persistent session, so a sign-in (SharePoint,
// Google Docs, …) is made once, works in every tab and survives restarts. It is
// separate from the Workbench session.
const PREVIEW_PARTITION = 'persist:preview';

const browserViewMap = new Map(); // id → WebContentsView
let browserSeq = 0;
let previewSessionReady = false;

function previewSession() {
  const ses = session.fromPartition(PREVIEW_PARTITION);
  if (!previewSessionReady) {
    previewSessionReady = true;
    ses.setUserAgent(chromeUserAgent(ses.getUserAgent()));
    denyPermissions(ses);
    noDictionaryDownload(ses);
    // A local page may load files from its own folder, not others on the disk
    ses.webRequest.onBeforeRequest({ urls: ['file://*/*'] }, (details, callback) => {
      if (details.resourceType === 'mainFrame') return callback({});
      const page = details.webContents ? details.webContents.getURL() : '';
      const cancel = !fileRequestAllowed(details.url, page, os.homedir());
      if (cancel) console.log(`[main] blocked file request ${details.url}`);
      callback({ cancel });
    });
    // Google sign-in blocks embedded Chromium; present as Firefox there
    ses.webRequest.onBeforeSendHeaders({ urls: FIREFOX_SIGN_IN_URLS }, (details, callback) => {
      callback({ requestHeaders: signInRequestHeaders(details.requestHeaders) });
    });
    // teamaicoder:// links are handled by the view they're clicked in (see
    // handleAppUrl). Registering the scheme keeps any that get past that, such
    // as fetches or iframes, from going to the OS: they get an empty response.
    ses.protocol.handle('teamaicoder', () => new Response(null, { status: 204 }));
    // Hide WebAuthn so sign-in pages skip passkeys Electron can't complete
    ses.registerPreloadScript({
      type: 'frame',
      id: 'preview-no-passkeys',
      filePath: path.join(__dirname, 'main', 'preview-preload.js'),
    });
  }
  return ses;
}

function previewWebPreferences() {
  return { nodeIntegration: false, contextIsolation: true, sandbox: true, spellcheck: process.platform === 'darwin', session: previewSession() };
}

// Popups and new-tab links from preview pages. Sign-in popups become child
// windows on the same session (window.opener intact, so they close back into
// the page); links asking for a new tab open as another preview tab.
// homeSection: the section whose Status tab this is, which may use
// teamaicoder:// links; popups never may.
function handlePreviewWindowOpen(contents, parentWin, onNewTab, homeSection = null) {
  guardAppLinks(contents, homeSection);
  contents.setWindowOpenHandler(details => {
    if (handleAppUrl(details.url, trustedHomeSection(contents, homeSection))) return { action: 'deny' };
    if (windowOpenTarget(details) === 'tab') {
      onNewTab(details.url);
      return { action: 'deny' };
    }
    return {
      action: 'allow',
      overrideBrowserWindowOptions: {
        parent: parentWin || undefined,
        width: 520, height: 680,
        show: !IS_TEST,
        autoHideMenuBar: true,
        webPreferences: previewWebPreferences(),
      },
    };
  });
  contents.on('did-create-window', child => {
    handlePreviewWindowOpen(child.webContents, child, onNewTab);
  });
}

// The Status section a view's teamaicoder:// links act for: only while it shows
// the board (a local page, or a page on the configured board's site)
function trustedHomeSection(contents, homeSection) {
  if (!homeSection) return null;
  const cfg = loadPrefs(prefsPath).sectionHome[homeSection];
  return statusPageTrusted(contents.getURL(), cfg && cfg.page) ? homeSection : null;
}

// teamaicoder:// navigations (links, GET forms) never leave the page: a Status
// view acts on them, any other view drops them. In a Status view, file://
// links get the in-app marker.
function guardAppLinks(contents, homeSection) {
  contents.on('will-frame-navigate', details => {
    const { url, isMainFrame } = details;
    if (isAppUrl(url)) {
      details.preventDefault();
      handleAppUrl(url, isMainFrame ? trustedHomeSection(contents, homeSection) : null);
      return;
    }
    if (homeSection && isMainFrame) {
      const marked = addInAppMarker(url);
      if (marked !== url) {
        details.preventDefault();
        contents.loadURL(marked).catch(() => {});
      }
    }
  });
}

// opts.home: the section id when this view is that section's Status tab
ipcMain.handle('browser:create', (event, opts = {}) => {
  const id = String(++browserSeq);
  const view = new WebContentsView({ webPreferences: previewWebPreferences() });
  const homeSection = HOME_SECTIONS.includes(opts && opts.home) ? opts.home : null;
  view.homeSection = homeSection;
  browserViewMap.set(id, view);
  const wc = view.webContents;

  const fwd = (type, payload) => {
    try { event.sender.send('browser:event', { id, type, ...payload }); } catch {}
  };
  const navState = () => ({ canGoBack: wc.navigationHistory.canGoBack(), canGoForward: wc.navigationHistory.canGoForward() });
  // A Status view reports URLs without the in-app marker
  const shown = url => (homeSection ? stripInAppMarker(url) : url);
  wc.on('did-navigate',         (_, url)              => fwd('navigate', { url: shown(url), ...navState() }));
  wc.on('did-navigate-in-page', (_, url, isMainFrame) => { if (isMainFrame) fwd('navigate', { url: shown(url), ...navState() }); });
  wc.on('page-title-updated',   (_, title)            => fwd('title', { title }));
  wc.on('did-fail-load',        (_, code, desc, url)  => {
    if (code !== -3) console.warn(`[main] browser:fail id=${id} code=${code} ${desc} ${url}`);
  });
  handlePreviewWindowOpen(wc, BrowserWindow.fromWebContents(event.sender), url => fwd('open-tab', { url }), homeSection);

  console.log(`[main] browser:create → id=${id}${homeSection ? ` (status: ${homeSection})` : ''}`);
  return id;
});

ipcMain.handle('browser:navigate', async (_, { id, url }) => {
  const view = browserViewMap.get(id);
  if (!view) return;
  const target = view.homeSection ? addInAppMarker(url) : url;
  console.log(`[main] browser:navigate id=${id} url=${target}`);
  await view.webContents.loadURL(target);
});

ipcMain.handle('browser:back', (_, { id }) => {
  const nav = browserViewMap.get(id)?.webContents.navigationHistory;
  if (nav?.canGoBack()) nav.goBack();
});

ipcMain.handle('browser:forward', (_, { id }) => {
  const nav = browserViewMap.get(id)?.webContents.navigationHistory;
  if (nav?.canGoForward()) nav.goForward();
});

ipcMain.handle('browser:reload', (_, { id }) => {
  browserViewMap.get(id)?.webContents.reload();
});

// Open the page the tab is showing in the system browser
ipcMain.handle('browser:open-external', (_, { id }) => {
  const url = browserViewMap.get(id)?.webContents.getURL();
  if (url) openExternalIfWeb(url);
});

ipcMain.on('browser:show', (event, { id, bounds }) => {
  const view = browserViewMap.get(id);
  if (!view) return;
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;
  if (!win.contentView.children.includes(view)) win.contentView.addChildView(view);
  view.setBounds({
    x: Math.round(bounds.x), y: Math.round(bounds.y),
    width: Math.max(1, Math.round(bounds.width)), height: Math.max(1, Math.round(bounds.height)),
  });
});

ipcMain.on('browser:hide', (event, { id }) => {
  const view = browserViewMap.get(id);
  if (!view) return;
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) try { win.contentView.removeChildView(view); } catch (e) {
    console.warn(`[main] browser:hide removeChildView failed id=${id}:`, e.message);
  }
});

ipcMain.handle('browser:destroy', (event, { id }) => {
  const view = browserViewMap.get(id);
  if (!view) return;
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win) try { win.contentView.removeChildView(view); } catch (e) {
    console.warn(`[main] browser:destroy removeChildView failed id=${id}:`, e.message);
  }
  browserViewMap.delete(id);
  try { view.webContents.close(); } catch (e) {
    console.warn(`[main] browser:destroy webContents.close failed id=${id}:`, e.message);
  }
  console.log(`[main] browser:destroy id=${id}`);
});

// ── Workbench (the dashboard as a web tab) ────────────────────────────────────

// One view for the whole app. Its persistent partition keeps the dashboard's
// session (cookies, storage) across restarts, separate from other browser tabs.
let workbenchView = null;
let workbenchOrigin = null;

function sendToWindows(channel, payload) {
  for (const w of BrowserWindow.getAllWindows()) {
    try { w.webContents.send(channel, payload); } catch {}
  }
}

function openExternalIfWeb(url) {
  try {
    const { protocol } = new URL(url);
    if (protocol === 'http:' || protocol === 'https:') shell.openExternal(url);
  } catch {}
}

function getWorkbenchView() {
  if (workbenchView) return workbenchView;
  workbenchView = new WebContentsView({
    webPreferences: { nodeIntegration: false, contextIsolation: true, partition: 'persist:workbench' },
  });
  denyPermissions(workbenchView.webContents.session);
  noDictionaryDownload(workbenchView.webContents.session);
  const wc = workbenchView.webContents;

  // Links that leave the dashboard open in the system browser, not inside the app
  wc.setWindowOpenHandler(({ url }) => { openExternalIfWeb(url); return { action: 'deny' }; });
  wc.on('will-navigate', (e, url) => {
    let origin = null;
    try { origin = new URL(url).origin; } catch {}
    if (origin !== workbenchOrigin) {
      e.preventDefault();
      openExternalIfWeb(url);
    }
  });

  wc.on('did-finish-load', () => sendToWindows('workbench:event', { type: 'loaded', url: wc.getURL() }));
  wc.on('did-fail-load', (_, code, desc, url, isMainFrame) => {
    if (code === -3 || !isMainFrame) return;   // -3 = aborted by a newer navigation
    console.warn(`[main] workbench:fail code=${code} ${desc} ${url}`);
    sendToWindows('workbench:event', { type: 'fail', code, desc, url });
  });
  return workbenchView;
}

ipcMain.handle('workbench:load', async (_, url) => {
  const target = normalizeWorkbenchUrl(url);
  if (!target) return false;
  workbenchOrigin = new URL(target).origin;
  console.log(`[main] workbench:load ${target}`);
  getWorkbenchView().webContents.loadURL(target).catch(() => {});   // failures arrive as 'fail' events
  return true;
});

ipcMain.handle('workbench:reload', () => {
  if (workbenchView) workbenchView.webContents.reload();
});

ipcMain.on('workbench:show', (event, { bounds }) => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (!win) return;
  const view = getWorkbenchView();
  if (!win.contentView.children.includes(view)) win.contentView.addChildView(view);
  view.setBounds({
    x: Math.round(bounds.x), y: Math.round(bounds.y),
    width: Math.max(1, Math.round(bounds.width)), height: Math.max(1, Math.round(bounds.height)),
  });
});

ipcMain.on('workbench:hide', event => {
  const win = BrowserWindow.fromWebContents(event.sender);
  if (win && workbenchView) try { win.contentView.removeChildView(workbenchView); } catch {}
});

// View ▸ Clear Browser Data…: after asking, signs out of every site in the
// app's browser tabs (the shared preview session: browser and Chat + Preview
// tabs, Status boards, Issues boards) and deletes their cookies, site storage
// and cache. Files, projects, tabs and the Workbench tab's own session are kept.
const CLEAR_BROWSER_DATA_DETAIL =
  "This signs you out of every site you've used in TeamAICoder's browser tabs, Chat + Preview, Status boards and Issues boards, " +
  'and deletes their cookies, saved site data (local storage, databases, service workers) and cache.\n\n' +
  "Not affected: your files, projects and open tabs, your GitHub sign-in in the top bar, the Workbench tab, and your system browser.";

async function clearBrowserData(win) {
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning',
    buttons: ['Clear Browser Data', 'Cancel'],
    defaultId: 1,
    cancelId: 1,
    message: 'Clear browser data?',
    detail: CLEAR_BROWSER_DATA_DETAIL,
  });
  if (response !== 0) return false;
  const ses = previewSession();
  await ses.clearStorageData();
  await ses.clearCache();
  await ses.clearAuthCache();
  for (const view of browserViewMap.values()) { try { view.webContents.reload(); } catch {} }
  console.log('[main] cleared browser data (preview session)');
  await dialog.showMessageBox(win, { type: 'info', buttons: ['OK'], message: 'Browser data cleared.', detail: 'Sites in the app\'s browser tabs will ask you to sign in again.' });
  return true;
}

// Menu bar: Workbench → Set Workbench URL… / Reload Workbench
function addWorkbenchMenu() {
  const menu = Menu.getApplicationMenu() || new Menu();
  // Files and folders whose names start with a dot (.git, .cache…) are hidden
  // in the sidebar unless this is on
  const view = menu.items.find(item => item.role === 'viewmenu' || item.label === 'View');
  if (view && view.submenu) {
    view.submenu.append(new MenuItem({ type: 'separator' }));
    view.submenu.append(new MenuItem({
      id: 'view-show-hidden',
      label: 'Show Hidden Files',
      type: 'checkbox',
      accelerator: 'CmdOrCtrl+Shift+.',
      checked: loadPrefs(prefsPath).showHidden,
      click: item => sendToWindows('view:show-hidden', { on: item.checked }),
    }));
    view.submenu.append(new MenuItem({
      id: 'view-clear-browser-data',
      label: 'Clear Browser Data…',
      click: (_item, win) => clearBrowserData(win || BrowserWindow.getAllWindows()[0]),
    }));
  }
  menu.append(new MenuItem({
    label: 'Workbench',
    submenu: [
      { id: 'workbench-set-url', label: 'Set Workbench URL…', click: () => sendToWindows('workbench:configure', {}) },
      { id: 'workbench-reload', label: 'Reload Workbench', click: () => workbenchView?.webContents.reload() },
    ],
  }));
  menu.append(new MenuItem({
    // Windows and Linux read a single & as a keyboard-shortcut marker and hide it
    label: process.platform === 'darwin' ? 'Plan & Track' : 'Plan && Track',
    id: 'menu-plan',
    submenu: [
      { id: 'home-plan-set', label: 'Set Status Board…', click: () => sendToWindows('home:configure', { section: 'plan' }) },
      { id: 'home-plan-clear', label: 'Clear Status Board', click: () => sendToWindows('home:clear', { section: 'plan' }) },
    ],
  }));
  menu.append(new MenuItem({
    label: 'Projects',
    submenu: [
      { id: 'projects-add-folder', label: 'Add Project Folder…', click: () => sendToWindows('projects:command', { type: 'add-folder' }) },
      { id: 'projects-import', label: 'Import Projects from Markdown Files…', click: () => sendToWindows('projects:command', { type: 'import' }) },
      { id: 'projects-reimport', label: 'Re-import Projects', click: () => sendToWindows('projects:command', { type: 'reimport' }) },
    ],
  }));
  addUpdateMenuItem(menu);
  Menu.setApplicationMenu(menu);
}

// ── New-version notice ────────────────────────────────────────────────────────
// Off by default. When on, at most once a day, main asks GitHub's public
// releases API for the latest release, with no cookies and no details about
// the user, and the top bar links to the release page. Its state lives in its
// own file, because the renderer rewrites the whole preferences file.
// Tests set TAC_UPDATE_URL to a stub server; without it, test mode never checks.

const UPDATE_URL = IS_TEST ? process.env.TAC_UPDATE_URL || null : updateCheck.RELEASES_URL;
const updateStateFile = () => path.join(app.getPath('userData'), 'update-check.json');
let updateOffered = null;      // { version, url } found this run
let updateChecking = false;

async function checkForUpdate() {
  const state = updateCheck.loadState(updateStateFile());
  if (!UPDATE_URL || updateChecking || !updateCheck.shouldCheck(state, Date.now())) return;
  updateChecking = true;
  updateCheck.saveState(updateStateFile(), { ...state, lastAt: Date.now() });
  try {
    const res = await electronNet.fetch(UPDATE_URL, {
      headers: { Accept: 'application/vnd.github+json', 'User-Agent': 'TeamAICoder' },
      credentials: 'omit',
      cache: 'no-store',
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) { console.log(`[main] update check: ${res.status}`); return; }
    const offer = updateCheck.updateOffer(await res.json(), app.getVersion(), updateCheck.loadState(updateStateFile()).dismissed);
    console.log(`[main] update check: ${offer ? `${offer.version} available` : 'up to date'}`);
    if (offer) {
      updateOffered = offer;
      sendToWindows('update:available', offer);
    }
  } catch (e) {
    console.log(`[main] update check failed: ${e.name}`);
  } finally {
    updateChecking = false;
  }
}

function setUpdateChecks(enabled) {
  const state = updateCheck.loadState(updateStateFile());
  updateCheck.saveState(updateStateFile(), { ...state, enabled });
  console.log(`[main] update checks ${enabled ? 'on' : 'off'}`);
  if (enabled) checkForUpdate();
  else if (updateOffered) { updateOffered = null; sendToWindows('update:available', null); }
}

// Help ▸ Check for New Versions (a check box, unticked by default)
function addUpdateMenuItem(menu) {
  let help = menu.items.find(i => i.role === 'help');
  if (!help) {
    help = new MenuItem({ role: 'help', submenu: [] });
    menu.append(help);
  }
  const REPO = 'https://github.com/teamaicoder/teamai-desktop';
  help.submenu.append(new MenuItem({ id: 'help-guide', label: 'Getting Started Guide', click: () => openExternalIfWeb(`${REPO}/blob/main/docs/getting-started.md`) }));
  help.submenu.append(new MenuItem({ id: 'help-troubleshooting', label: 'Troubleshooting', click: () => openExternalIfWeb(`${REPO}/blob/main/docs/troubleshooting.md`) }));
  help.submenu.append(new MenuItem({ id: 'help-report', label: 'Report a Problem…', click: () => openExternalIfWeb(`${REPO}/issues/new`) }));
  help.submenu.append(new MenuItem({ type: 'separator' }));
  help.submenu.append(new MenuItem({
    id: 'update-check-auto',
    label: 'Check for New Versions',
    type: 'checkbox',
    checked: updateCheck.loadState(updateStateFile()).enabled,
    click: item => setUpdateChecks(item.checked),
  }));
  // macOS has About in the app menu already
  if (process.platform !== 'darwin') {
    help.submenu.append(new MenuItem({ type: 'separator' }));
    help.submenu.append(new MenuItem({ id: 'help-about', label: 'About TeamAICoder', role: 'about' }));
  }
}

ipcMain.handle('update:get', () => updateOffered);

ipcMain.handle('update:open', () => {
  if (updateOffered) shell.openExternal(updateOffered.url);
});

ipcMain.handle('update:dismiss', () => {
  if (!updateOffered) return;
  const state = updateCheck.loadState(updateStateFile());
  updateCheck.saveState(updateStateFile(), { ...state, dismissed: updateOffered.version });
  updateOffered = null;
});
