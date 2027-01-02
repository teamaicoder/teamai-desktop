'use strict';

// ── SVG icon library ──────────────────────────────────────────────────────────
const IC = {
  home: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/></svg>',
  folder:    `<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M20 6h-8l-2-2H4a2 2 0 0 0-2 2v12c0 1.1.9 2 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2z"/></svg>`,
  fileMd:    `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>`,
  fileJson:  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><path d="M10 13a2 2 0 1 0 0-2M14 11a2 2 0 1 0 0 2"/></svg>`,
  fileText:  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><line x1="10" y1="9" x2="8" y2="9"/></svg>`,
  terminal:  `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="4,17 10,11 4,5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>`,
  arrowUp:   `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"/><polyline points="5,12 12,5 19,12"/></svg>`,
  starOn:    `<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>`,
  starOff:   `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></svg>`,
  close:     `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`,
  chevron:   `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9,18 15,12 9,6"/></svg>`,
  folderOpen:`<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>`,
  changeRoot:`<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>`,
  edit:      `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>`,
  eye:       `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>`,
  save:      `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17,21 17,13 7,13 7,21"/><polyline points="7,3 7,8 15,8"/></svg>`,
  branch:    `<svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>`,
  fileImg:   `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21,15 16,10 5,21"/></svg>`,
  fileHtml:  `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="16,18 22,12 16,6"/><polyline points="8,6 2,12 8,18"/></svg>`,
  trash:     `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3,6 5,6 21,6"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/></svg>`,
  newFile:   `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="12" y1="18" x2="12" y2="12"/><line x1="9" y1="15" x2="15" y2="15"/></svg>`,
  newFolder: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/><line x1="12" y1="11" x2="12" y2="17"/><line x1="9" y1="14" x2="15" y2="14"/></svg>`,
  split:     `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="3" width="20" height="18" rx="2"/><line x1="10" y1="3" x2="10" y2="21"/><polyline points="4.5,9 6.5,11 4.5,13"/></svg>`,
  back:      `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="15,18 9,12 15,6"/></svg>`,
  forward:   `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9,18 15,12 9,6"/></svg>`,
  reload:    `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23,4 23,10 17,10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>`,
  external:  `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15,3 21,3 21,9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>`,
  browser:   `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>`,
};

// ── CodeMirror mode map ───────────────────────────────────────────────────────
const CM_MODE_MAP = {
  '.js':   { name: 'javascript' },
  '.mjs':  { name: 'javascript' },
  '.cjs':  { name: 'javascript' },
  '.ts':   { name: 'javascript', typescript: true },
  '.tsx':  { name: 'javascript', typescript: true },
  '.jsx':  { name: 'javascript' },
  '.yaml': 'yaml',
  '.yml':  'yaml',
  '.py':   'python',
  '.sh':   'shell',
  '.bash': 'shell',
  '.zsh':  'shell',
  '.fish': 'shell',
  '.css':  'css',
  '.scss': 'css',
  '.html': 'htmlmixed',
  '.htm':  'htmlmixed',
  '.xml':  'xml',
  '.svg':  'xml',
  '.go':   'go',
  '.rb':   'ruby',
  '.rs':   'rust',
  '.c':    'clike',
  '.cpp':  'clike',
  '.h':    'clike',
  '.java': 'clike',
  '.cs':   'clike',
  '.toml': 'toml',
};

const cmInstances = new Map();

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.gif', '.webp', '.svg', '.bmp', '.ico']);
const HTML_EXTS  = new Set(['.html', '.htm']);
function fileTypeFor(ext) {
  if (ext === '.md')          return 'markdown';
  if (ext === '.json')        return 'json';
  if (IMAGE_EXTS.has(ext))    return 'image';
  if (HTML_EXTS.has(ext))     return 'html';
  return 'text';
}

// ── State ─────────────────────────────────────────────────────────────────────
const state = {
  currentDir: null,
  rootDir: null,
  entries: [],
  tabs: [],        // { id, type, title, path?, fileType?, content?, editMode?, dirty?, ptyId? }
  activeTabId: null,
  prefs: {
    starredFolders: [], lastOpenFolder: null, sectionFolders: {}, workbenchUrl: null, splitRatio: 0.4,
    projects: [], activeProject: null, portfolioDir: null, workspaceRoot: null,
    showHidden: false, sectionHome: {}, issueBoards: {}, issuesApp: {},
  },
  projectApps: null,
  gitBranches: {}, // path → branch name
  gitScanGen: 0,
};

// ptyId → { term: Terminal, fitAddon: FitAddon }
const terminals = new Map();

// Tab-bar + button: body-appended dropdown menus (fixed-positioned to escape overflow-y:hidden).
// barMenus maps bar element → its current floating menu so we can clean up on re-render.
const barMenus = new WeakMap();

// One document-level handler closes any open dropdown when clicking outside.
let _activeTabMenu = null;
document.addEventListener('click', e => {
  if (!_activeTabMenu) return;
  if (!_activeTabMenu.contains(e.target) && !_activeTabMenu._btn.contains(e.target)) {
    _activeTabMenu.style.display = 'none';
    if (_activeTabMenu._onClose) _activeTabMenu._onClose();
    _activeTabMenu = null;
  }
}, true);

// Tab bars re-render often (a page loading in a browser tab updates its title
// and URL), so an open menu is kept and reused by the next buildTabAddButton
// instead of being removed while the user is choosing from it.
function clearTabAddMenus(bar) {
  const prev = barMenus.get(bar);
  if (prev && _activeTabMenu !== prev) {
    prev.remove();
    barMenus.delete(bar);
  }
}

function buildTabAddButton(bar, { onNewFile, onNewBrowser, onNewTerminal, onNewSplit, onOpen, onClose }) {
  const wrap = document.createElement('div');
  wrap.className = 'tab-add-wrap';

  const btn = document.createElement('button');
  btn.className = 'tab-add-btn';
  btn.title = 'New tab';
  btn.textContent = '+';
  wrap.appendChild(btn);

  const open = barMenus.get(bar);
  const reuse = open && open.isConnected && _activeTabMenu === open;
  const menu = reuse ? open : document.createElement('div');
  menu._btn = btn;
  menu._onClose = onClose ?? null;

  function closeMenu() {
    menu.style.display = 'none';
    if (_activeTabMenu === menu) _activeTabMenu = null;
    if (menu._onClose) menu._onClose();
  }
  menu._close = closeMenu;

  if (!reuse) {
    menu.className = 'tab-add-menu';
    document.body.appendChild(menu);
    barMenus.set(bar, menu);
  }

  function addItem(icon, label, handler) {
    const item = document.createElement('button');
    item.className = 'tab-add-item';
    item.innerHTML = `${icon} <span>${label}</span>`;
    item.addEventListener('click', e => {
      e.stopPropagation();
      console.log(`[app] tab + menu: "${label}" clicked`);
      menu._close();
      handler();
    });
    menu.appendChild(item);
  }

  if (reuse) {
    // Keep the open menu (and its items) as they are; only re-point the button
    wireTabAddButton(btn, menu, onOpen);
    return wrap;
  }

  addItem(IC.newFile,  'New File',    () => onNewFile().catch(err => console.error('[app] New File failed:', err)));
  addItem(IC.browser,  'New Browser', () => Promise.resolve(onNewBrowser()).catch(err => console.error('[app] New Browser failed:', err)));
  if (onNewTerminal) {
    addItem(IC.terminal, 'New Terminal', () => Promise.resolve(onNewTerminal()).catch(err => console.error('[app] New Terminal failed:', err)));
  }
  if (onNewSplit) {
    addItem(IC.split, 'New Chat + Preview', () => Promise.resolve(onNewSplit()).catch(err => console.error('[app] New Chat + Preview failed:', err)));
  }

  wireTabAddButton(btn, menu, onOpen);
  return wrap;
}

function wireTabAddButton(btn, menu, onOpen) {
  btn.addEventListener('click', e => {
    e.stopPropagation();
    const isOpen = menu.style.display === 'flex';
    // Close any other open menu first
    if (_activeTabMenu && _activeTabMenu !== menu) {
      _activeTabMenu.style.display = 'none';
      if (_activeTabMenu._onClose) _activeTabMenu._onClose();
      _activeTabMenu = null;
    }
    if (isOpen) {
      menu._close();
    } else {
      const r = btn.getBoundingClientRect();
      menu.style.left = r.left + 'px';
      menu.style.top = r.bottom + 4 + 'px';
      menu.style.display = 'flex';
      _activeTabMenu = menu;
      if (onOpen) onOpen();
    }
  });
}

// ── Utilities ─────────────────────────────────────────────────────────────────
// Unique suffix for tab ids (several tabs can be created in the same millisecond on restore)
let tabSeq = 0;
const uid = () => `${Date.now()}_${++tabSeq}`;

// Add a tab to a tab list, right after afterId when given, otherwise at the end
function insertTab(tabs, tab, afterId) {
  const i = afterId ? tabs.findIndex(t => t.id === afterId) : -1;
  if (i >= 0) tabs.splice(i + 1, 0, tab);
  else tabs.push(tab);
}

const esc = s => String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

function findTabPane(tabId) {
  for (const el of document.querySelectorAll('.tab-pane')) {
    if (el.dataset.tabId === tabId) return el;
  }
  return null;
}

// ── Preferences ───────────────────────────────────────────────────────────────
async function savePrefs() {
  await window.api.savePrefs(state.prefs);
}

function isStarred(path) { return state.prefs.starredFolders.includes(path); }

async function toggleStar(path) {
  const i = state.prefs.starredFolders.indexOf(path);
  if (i >= 0) state.prefs.starredFolders.splice(i, 1);
  else state.prefs.starredFolders.push(path);
  await savePrefs();
  renderSidebarHeader();
  renderStarredSection();
  renderFileList();
}

// ── Navigation ────────────────────────────────────────────────────────────────
// Names starting with a dot (.git, .cache…) are hidden unless View ▸ Show
// Hidden Files is on
function visibleEntries(entries) {
  return state.prefs.showHidden ? entries : entries.filter(e => !e.name.startsWith('.'));
}

function setShowHidden(on) {
  state.prefs.showHidden = on;
  savePrefs();
  if (state.currentDir) navigateTo(state.currentDir);
  for (const sec of Object.values(SECTIONS)) if (sec.s.currentDir) sec.navigateTo(sec.s.currentDir);
}

async function navigateTo(dir) {
  console.log(`[app] navigateTo "${dir}"`);
  state.entries = visibleEntries(await window.api.listDir(dir));
  console.log(`[app] listDir → ${state.entries.length} entries`);
  state.currentDir = dir;
  state.gitBranches = {};
  state.gitScanGen++;
  state.prefs.lastOpenFolder = dir;
  await savePrefs();

  renderSidebarHeader();
  renderSidebarToolbar();
  renderStarredSection();
  renderFileList();

  if (isStarred(dir)) scanGitBranches(state.entries, state.gitScanGen);
}

async function scanGitBranches(entries, gen) {
  const dirs = entries.filter(e => e.isDir);
  await Promise.all(dirs.map(async entry => {
    const branch = await window.api.gitBranch(entry.path);
    if (gen !== state.gitScanGen || !branch) return;
    state.gitBranches[entry.path] = branch;
    // Update just the badge element — no full re-render
    const badge = document.querySelector(`.git-badge[data-path="${entry.path.replace(/"/g, '\\"')}"]`);
    if (badge) {
      badge.innerHTML = `${IC.branch} <span>${esc(branch)}</span>`;
      badge.style.display = 'flex';
    }
  }));
}

// ── Sidebar: header ───────────────────────────────────────────────────────────
function renderSidebarHeader() {
  const dir = state.currentDir;
  const canGoUp = dir && state.rootDir && dir !== state.rootDir;
  const starred = dir && isStarred(dir);
  const name = dir ? TacPaths.basename(dir) : 'Files';

  const header = document.getElementById('sidebar-header');
  header.innerHTML = '';

  const iconSpan = document.createElement('span');
  iconSpan.className = 'sidebar-header-icon';
  iconSpan.innerHTML = IC.folderOpen;
  header.appendChild(iconSpan);

  const nameSpan = document.createElement('span');
  nameSpan.className = 'sidebar-header-name';
  nameSpan.title = dir || '';
  nameSpan.textContent = name;
  header.appendChild(nameSpan);

  if (canGoUp) {
    const btn = document.createElement('button');
    btn.className = 'icon-btn';
    btn.title = 'Go up';
    btn.innerHTML = IC.arrowUp;
    btn.onclick = () => navigateTo(parentOf(dir));
    header.appendChild(btn);
  }

  if (dir) {
    const btn = document.createElement('button');
    btn.className = `icon-btn${starred ? ' active' : ''}`;
    btn.title = starred ? 'Remove from starred' : 'Star this folder';
    btn.innerHTML = starred ? IC.starOn : IC.starOff;
    btn.onclick = () => toggleStar(dir);
    header.appendChild(btn);
  }

  const changeBtn = document.createElement('button');
  changeBtn.className = 'icon-btn';
  changeBtn.title = 'Change root folder';
  changeBtn.innerHTML = IC.changeRoot;
  changeBtn.onclick = async () => {
    const picked = await window.api.openFolder(state.rootDir ?? window.api.homedir());
    if (!picked) return;
    state.rootDir = picked;
    await navigateTo(picked);
  };
  header.appendChild(changeBtn);
}

// ── Sidebar: toolbar ──────────────────────────────────────────────────────────
function renderSidebarToolbar() {
  const toolbar = document.getElementById('sidebar-toolbar');
  if (!toolbar) return;
  toolbar.innerHTML = '';
  const dir = state.currentDir;
  if (!dir) return;

  const newFileBtn = document.createElement('button');
  newFileBtn.className = 'sidebar-toolbar-btn';
  newFileBtn.title = 'New file in current folder';
  newFileBtn.innerHTML = `${IC.newFile} <span>New File</span>`;
  newFileBtn.onclick = () => startInlineCreate({ parentDir: dir, createDir: false, section: 'build' });
  toolbar.appendChild(newFileBtn);

  const newFolderBtn = document.createElement('button');
  newFolderBtn.className = 'sidebar-toolbar-btn';
  newFolderBtn.title = 'New folder in current folder';
  newFolderBtn.innerHTML = `${IC.newFolder} <span>New Folder</span>`;
  newFolderBtn.onclick = () => startInlineCreate({ parentDir: dir, createDir: true, section: 'build' });
  toolbar.appendChild(newFolderBtn);
}

// ── Sidebar: starred ──────────────────────────────────────────────────────────
function renderStarredSection() {
  const sec = document.getElementById('starred-section');
  const starred = state.prefs.starredFolders;
  sec.innerHTML = '';
  renderProjectRepos(sec);

  if (starred.length === 0) return;

  const label = document.createElement('div');
  label.className = 'starred-label';
  label.textContent = 'Starred';
  sec.appendChild(label);

  for (const path of starred) {
    const row = document.createElement('div');
    row.className = `starred-row${state.currentDir === path ? ' active' : ''}`;

    row.innerHTML = `<span style="color:var(--color-star);flex-shrink:0">${IC.starOn}</span>
      <span class="starred-row-name" title="${esc(path)}">${esc(TacPaths.basename(path))}</span>`;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'icon-btn';
    removeBtn.title = 'Remove from starred';
    removeBtn.innerHTML = IC.close;
    removeBtn.style.cssText = 'width:18px;height:18px;opacity:0.5';
    removeBtn.onclick = e => { e.stopPropagation(); toggleStar(path); };
    row.appendChild(removeBtn);

    row.onclick = () => { state.rootDir = path; navigateTo(path); };
    sec.appendChild(row);
  }

  const div = document.createElement('div');
  div.className = 'starred-divider';
  sec.appendChild(div);
}

// ── Sidebar: file list ────────────────────────────────────────────────────────
function renderFileList() {
  const container = document.getElementById('file-list');
  container.innerHTML = '';

  for (const entry of state.entries) {
    container.appendChild(buildFileRow(entry));
  }
}

function buildFileRow(entry) {
  const { path, name, isDir } = entry;
  const ext = TacPaths.extname(path);
  const starred = isDir && isStarred(path);
  const selected = !isDir && path === state.activeTabId;

  const row = document.createElement('div');
  row.className = `file-row${selected ? ' selected' : ''}`;
  row.dataset.path = path;
  row.addEventListener('contextmenu', e => {
    e.preventDefault();
    window.api.showContextMenu(path, isDir, 'build');
  });

  // ── Main row (icon + name + actions) ────────────────────────────────────
  const main = document.createElement('div');
  main.className = 'file-row-main';

  // Icon
  const iconEl = document.createElement('span');
  iconEl.className = 'file-row-icon';
  if (isDir) {
    iconEl.innerHTML = IC.folder;
    iconEl.style.color = 'var(--color-folder)';
  } else if (ext === '.md') {
    iconEl.innerHTML = IC.fileMd;
    iconEl.style.color = 'var(--color-md)';
  } else if (ext === '.json') {
    iconEl.innerHTML = IC.fileJson;
    iconEl.style.color = 'var(--color-json)';
  } else if (IMAGE_EXTS.has(ext)) {
    iconEl.innerHTML = IC.fileImg;
    iconEl.style.color = 'var(--color-image)';
  } else if (HTML_EXTS.has(ext)) {
    iconEl.innerHTML = IC.fileHtml;
    iconEl.style.color = 'var(--color-html)';
  } else {
    iconEl.innerHTML = IC.fileText;
    iconEl.style.color = 'var(--color-text-file)';
  }
  main.appendChild(iconEl);

  // Name
  const nameEl = document.createElement('span');
  nameEl.className = 'file-row-name';
  nameEl.title = path;
  nameEl.textContent = name;
  main.appendChild(nameEl);

  if (isDir) {
    // Star badge — always visible when starred, hidden on hover (actions replace it)
    if (starred) {
      const starAlways = document.createElement('button');
      starAlways.className = 'file-row-star-always';
      starAlways.title = 'Remove from starred';
      starAlways.innerHTML = IC.starOn;
      starAlways.onclick = e => { e.stopPropagation(); toggleStar(path); };
      main.appendChild(starAlways);
    }

    // Hover actions: new-file, terminal, star, trash
    const actions = document.createElement('div');
    actions.className = 'file-row-actions';

    const newFileBtn = document.createElement('button');
    newFileBtn.className = 'file-row-action';
    newFileBtn.title = 'New file here';
    newFileBtn.innerHTML = IC.newFile;
    newFileBtn.onclick = e => { e.stopPropagation(); startInlineCreate({ parentDir: path, createDir: false, section: 'build' }); };
    actions.appendChild(newFileBtn);

    const termBtn = document.createElement('button');
    termBtn.className = 'file-row-action terminal';
    termBtn.title = 'Open terminal here';
    termBtn.innerHTML = IC.terminal;
    termBtn.onclick = e => { e.stopPropagation(); openTerminalTab(path); };
    actions.appendChild(termBtn);

    const starBtn = document.createElement('button');
    starBtn.className = `file-row-action star${starred ? ' starred' : ''}`;
    starBtn.title = starred ? 'Remove from starred' : 'Star this folder';
    starBtn.innerHTML = starred ? IC.starOn : IC.starOff;
    starBtn.onclick = e => { e.stopPropagation(); toggleStar(path); };
    actions.appendChild(starBtn);

    const trashBtn = document.createElement('button');
    trashBtn.className = 'file-row-action danger';
    trashBtn.title = 'Delete folder';
    trashBtn.innerHTML = IC.trash;
    trashBtn.onclick = e => { e.stopPropagation(); doDeleteEntry(path, true, 'build'); };
    actions.appendChild(trashBtn);

    main.appendChild(actions);

    // Chevron — visible when not hovered (CSS handles this)
    if (!starred) {
      const chev = document.createElement('span');
      chev.className = 'file-row-chevron';
      chev.innerHTML = IC.chevron;
      main.appendChild(chev);
    }

    row.onclick = () => navigateTo(path);
  } else {
    // Hover actions for files: rename, trash
    const actions = document.createElement('div');
    actions.className = 'file-row-actions';

    const renameBtn = document.createElement('button');
    renameBtn.className = 'file-row-action';
    renameBtn.title = 'Rename';
    renameBtn.innerHTML = IC.edit;
    renameBtn.onclick = e => { e.stopPropagation(); startInlineRename({ path, isDir: false, section: 'build' }); };
    actions.appendChild(renameBtn);

    const trashBtn = document.createElement('button');
    trashBtn.className = 'file-row-action danger';
    trashBtn.title = 'Delete file';
    trashBtn.innerHTML = IC.trash;
    trashBtn.onclick = e => { e.stopPropagation(); doDeleteEntry(path, false, 'build'); };
    actions.appendChild(trashBtn);

    main.appendChild(actions);

    row.onclick = () => openFileTab(entry);
  }

  row.appendChild(main);

  // ── Git badge ────────────────────────────────────────────────────────────
  if (isDir) {
    const badge = document.createElement('div');
    badge.className = 'git-badge';
    badge.dataset.path = path;
    const branch = state.gitBranches[path];
    if (branch) {
      badge.innerHTML = `${IC.branch} <span>${esc(branch)}</span>`;
    } else {
      badge.style.display = 'none';
    }
    row.appendChild(badge);
  }

  return row;
}

// ── Tab management ────────────────────────────────────────────────────────────
function setActiveTab(id) {
  state.activeTabId = id;
  scheduleSessionSave();
  renderTabBar();

  document.querySelectorAll('.tab-pane').forEach(pane => {
    const isActive = pane.dataset.tabId === id;
    pane.classList.toggle('active', isActive);
    if (isActive) {
      const tab = state.tabs.find(t => t.id === id);
      if (tab?.ptyId != null) {
        const ti = terminals.get(tab.ptyId);
        // Focused, so typing goes straight into a terminal the user just opened or chose
        if (ti) requestAnimationFrame(() => { ti.fitAddon.fit(); ti.term.focus(); });
      }
    }
  });

  // Show the active browser view; hide all others
  for (const tab of state.tabs) {
    if (!tab.viewId) continue;
    if (tab.id === id) requestAnimationFrame(() => positionBrowserView(tab));
    else if (tab.viewId) window.api.browserHide(tab.viewId);
  }

  renderFileList();
}

// A tab's terminal (ptyId) and native web view (viewId) — split tabs have both
function disposeTabResources(tab) {
  if (tab.ptyId != null) {
    window.api.ptyKill(tab.ptyId);
    const ti = terminals.get(tab.ptyId);
    if (ti) { try { ti.term.dispose(); } catch { } }
    terminals.delete(tab.ptyId);
  }
  if (tab.viewId) {
    window.api.browserHide(tab.viewId);
    window.api.browserDestroy(tab.viewId);
  }
}

function closeTab(id) {
  const idx = state.tabs.findIndex(t => t.id === id);
  if (idx < 0) return;

  disposeTabResources(state.tabs[idx]);

  const editor = toastEditorInstances.get(id);
  if (editor) { try { editor.destroy(); } catch { } toastEditorInstances.delete(id); }

  cmInstances.delete(id);

  const pane = findTabPane(id);
  if (pane) pane.remove();

  state.tabs.splice(idx, 1);
  scheduleSessionSave();

  if (state.activeTabId === id) {
    const next = state.tabs[idx < state.tabs.length ? idx : state.tabs.length - 1];
    state.activeTabId = next?.id ?? null;
  }

  renderTabBar();
  if (state.activeTabId) setActiveTab(state.activeTabId);
  updatePanelVisibility();
}

function updatePanelVisibility() {
  const hasTabs = state.tabs.length > 0;
  document.getElementById('tab-bar').hidden = false;
  document.getElementById('tab-bar-divider').hidden = false;
  document.getElementById('empty-state').style.display = hasTabs ? 'none' : 'flex';
}

// ── Tab bar ───────────────────────────────────────────────────────────────────
function renderTabBar() {
  const bar = document.getElementById('tab-bar');
  clearTabAddMenus(bar);
  bar.innerHTML = '';

  for (const tab of state.tabs) {
    const isActive = tab.id === state.activeTabId;
    const isTerminal = tab.type === 'terminal';
    const isBrowser = tab.type === 'browser';
    const isSplit = tab.type === 'split';

    const chip = document.createElement('div');
    chip.className = `tab-chip${isActive ? ' active' : ''} ${isSplit ? 'split-tab' : isTerminal ? 'terminal-tab' : isBrowser ? 'browser-tab' : 'file-tab'}`;
    chip.title = tab.path || tab.url || tab.title;

    const iconSpan = document.createElement('span');
    iconSpan.className = 'tab-icon';
    if (isSplit) {
      iconSpan.innerHTML = IC.split;
      iconSpan.style.color = 'var(--color-primary)';
    } else if (isTerminal) {
      iconSpan.innerHTML = IC.terminal;
      iconSpan.style.color = 'var(--color-terminal)';
    } else if (isBrowser) {
      iconSpan.innerHTML = IC.browser;
      iconSpan.style.color = 'var(--color-primary)';
    } else {
      const ext = TacPaths.extname(tab.path || '');
      if (ext === '.md') { iconSpan.innerHTML = IC.fileMd; iconSpan.style.color = 'var(--color-md)'; }
      else if (ext === '.json') { iconSpan.innerHTML = IC.fileJson; iconSpan.style.color = 'var(--color-json)'; }
      else { iconSpan.innerHTML = IC.fileText; iconSpan.style.color = 'var(--color-text-file)'; }
    }
    chip.appendChild(iconSpan);

    const titleSpan = document.createElement('span');
    titleSpan.className = 'tab-title';
    titleSpan.textContent = tab.title;
    chip.appendChild(titleSpan);

    const closeBtn = document.createElement('button');
    closeBtn.className = 'tab-close';
    closeBtn.innerHTML = IC.close;
    closeBtn.title = 'Close tab';
    closeBtn.onclick = e => { e.stopPropagation(); closeTab(tab.id); };
    chip.appendChild(closeBtn);

    chip.onclick = () => setActiveTab(tab.id);
    bar.appendChild(chip);
  }

  bar.appendChild(buildTabAddButton(bar, {
    onNewFile: async () => {
      const defaultPath = state.currentDir || window.api.homedir();
      console.log(`[app] New File: opening file picker, defaultPath="${defaultPath}"`);
      const picked = await window.api.openFile(defaultPath);
      console.log(`[app] New File: picked="${picked ?? 'cancelled'}"`);
      if (!picked) return;
      openFileTab({ path: picked, name: TacPaths.basename(picked) });
    },
    onNewBrowser: () => {
      console.log('[app] New Browser: creating browser tab');
      openBrowserTab('');
    },
    onNewTerminal: () => {
      const cwd = state.currentDir || window.api.homedir();
      console.log(`[app] New Terminal: spawning terminal cwd="${cwd}"`);
      openTerminalTab(cwd);
    },
    onNewSplit: () => openSplitTab(state.currentDir || window.api.homedir()),
    onOpen: () => {
      // Hide native browser overlay so the dropdown renders on top
      for (const t of state.tabs) { if (t.viewId) window.api.browserHide(t.viewId); }
    },
    onClose: () => {
      // Restore the active browser view
      const active = state.tabs.find(t => t.id === state.activeTabId);
      if (active?.viewId) requestAnimationFrame(() => positionBrowserView(active));
    },
  }));
}

// ── Tab content (IndexedStack-style: all panes in DOM) ─────────────────────
function syncTabContents() {
  const container = document.getElementById('tab-content');

  // Track existing panes
  const existing = new Map();
  for (const pane of container.querySelectorAll('.tab-pane')) {
    existing.set(pane.dataset.tabId, pane);
  }

  const currentIds = new Set(state.tabs.map(t => t.id));

  // Remove stale panes (shouldn't happen — closeTab removes them, but be safe)
  for (const [id, pane] of existing) {
    if (!currentIds.has(id)) pane.remove();
  }

  // Create new panes
  for (const tab of state.tabs) {
    if (!existing.has(tab.id)) {
      const pane = document.createElement('div');
      pane.className = 'tab-pane';
      pane.dataset.tabId = tab.id;
      container.appendChild(pane);
      buildTabContent(pane, tab);
    }
  }
}

function buildTabContent(pane, tab) {
  if (tab.type === 'terminal') {
    buildTerminalPane(pane, tab);
  } else if (tab.type === 'browser') {
    buildBrowserPane(pane, tab);
  } else if (tab.type === 'split') {
    buildSplitPane(pane, tab, { onTitleChange: renderTabBar, reposition: () => positionBrowserView(tab) });
  } else {
    buildFilePane(pane, tab);
  }
}

// ── File pane ─────────────────────────────────────────────────────────────────
function buildFilePane(pane, tab) {
  if (tab.content === null) {
    pane.innerHTML = `<div class="loading"><div class="spinner"></div></div>`;
    return;
  }

  pane.innerHTML = '';

  const toolbar = document.createElement('div');
  toolbar.className = 'viewer-toolbar';
  pane.appendChild(toolbar);

  const body = document.createElement('div');
  pane.appendChild(body);

  if (tab.fileType === 'markdown') {
    buildMarkdownPane(pane, toolbar, body, tab);
  } else if (tab.fileType === 'json') {
    buildJsonPane(pane, toolbar, body, tab);
  } else if (tab.fileType === 'image') {
    buildImagePane(pane, toolbar, body, tab);
  } else if (tab.fileType === 'html') {
    buildHtmlPane(pane, toolbar, body, tab);
  } else {
    buildTextPane(pane, toolbar, body, tab);
  }
}

function updateTabContent(tabId) {
  const tab = state.tabs.find(t => t.id === tabId);
  if (!tab) return;
  const pane = findTabPane(tabId);
  if (!pane) return;
  buildFilePane(pane, tab);
}

// Markdown
// Tracks active Toast UI Editor instances by tab id so we can destroy them.
const toastEditorInstances = new Map();

function buildMarkdownPane(pane, toolbar, body, tab) {
  body.style.flex = '1';
  body.style.overflow = 'hidden';
  body.style.display = 'flex';
  body.style.flexDirection = 'column';

  if (tab.editMode) {
    body.innerHTML = '';

    const editor = new toastui.Editor({
      el: body,
      initialValue: tab.content || '',
      previewStyle: 'tab',
      initialEditType: 'wysiwyg',
      height: '100%',
      usageStatistics: false,
    });

    toastEditorInstances.set(tab.id, editor);

    editor.on('change', () => {
      if (!tab.dirty) {
        tab.dirty = true;
        const proxy = { get value() { return editor.getMarkdown(); } };
        renderDirtyIndicator(toolbar, tab, proxy);
      }
    });
  } else {
    // Destroy any lingering editor instance for this tab
    const prev = toastEditorInstances.get(tab.id);
    if (prev) { try { prev.destroy(); } catch { } toastEditorInstances.delete(tab.id); }

    body.className = 'markdown-body';
    body.style.overflowY = 'auto';
    window.api.renderMarkdown(tab.content || '').then(html => {
      const frag = TacSafeHtml.fragment(html);
      resolveMarkdownImages(frag, TacPaths.dirname(tab.path));
      body.replaceChildren(frag);
    });

    body.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a) return;
      const href = a.getAttribute('href');
      if (!href || href.startsWith('http://') || href.startsWith('https://') || href.startsWith('#')) return;
      e.preventDefault();
      const resolved = TacPaths.join(TacPaths.dirname(tab.path), href);
      const name = TacPaths.basename(resolved);
      openFileTab({ path: resolved, name });
    });
  }

  // Toggle edit button
  const editBtn = document.createElement('button');
  editBtn.className = 'toolbar-btn';
  editBtn.innerHTML = tab.editMode ? `${IC.eye} View` : `${IC.edit} Edit`;
  editBtn.onclick = async () => {
    if (tab.editMode) {
      const editor = toastEditorInstances.get(tab.id);
      tab.content = editor ? editor.getMarkdown() : tab.content;
      if (tab.dirty) {
        tab.dirty = false;
        await window.api.writeFile(tab.path, tab.content);
      }
    }
    tab.editMode = !tab.editMode;
    buildFilePane(pane, tab);
  };
  toolbar.appendChild(editBtn);
}

function renderDirtyIndicator(toolbar, tab, ta) {
  const existing = toolbar.querySelector('.save-btn');
  if (existing) existing.remove();
  if (!tab.dirty) return;

  const saveBtn = document.createElement('button');
  saveBtn.className = 'toolbar-btn primary save-btn';
  saveBtn.innerHTML = `${IC.save} Save`;
  saveBtn.onclick = async () => {
    tab.content = ta.value;
    tab.dirty = false;
    await window.api.writeFile(tab.path, tab.content);
    saveBtn.remove();
  };
  toolbar.insertBefore(saveBtn, toolbar.firstChild);
}

// JSON
function buildJsonPane(pane, toolbar, body, tab) {
  body.className = 'json-view';
  body.style.flex = '1';
  body.style.overflowY = 'auto';

  const content = (tab.content || '').trim();
  if (!content) {
    body.innerHTML = '<span style="color:var(--color-on-surface-muted)">Empty file</span>';
    return;
  }

  let parsed;
  try { parsed = JSON.parse(content); } catch {
    // Invalid JSON — fall back to plain text
    body.style.fontFamily = 'monospace';
    body.style.whiteSpace = 'pre-wrap';
    body.style.wordBreak = 'break-all';
    body.textContent = content;
    return;
  }

  body.innerHTML = `<ul style="padding-left:0">${renderJsonNode(parsed)}</ul>`;
}

function renderJsonNode(value) {
  if (value === null) return `<span class="json-null">null</span>`;
  if (typeof value === 'boolean') return `<span class="json-bool">${value}</span>`;
  if (typeof value === 'number') return `<span class="json-number">${value}</span>`;
  if (typeof value === 'string') return `<span class="json-string">${esc(JSON.stringify(value))}</span>`;

  if (Array.isArray(value)) {
    if (value.length === 0) return `<span class="json-bracket">[]</span>`;
    const items = value.map((v, i) =>
      `<li>${renderJsonNode(v)}${i < value.length - 1 ? '<span class="json-bracket">,</span>' : ''}</li>`
    ).join('');
    return `<details open><summary><span class="json-bracket">[</span><span class="json-preview">${value.length} item${value.length !== 1 ? 's' : ''}</span></summary><ul>${items}</ul><span class="json-bracket">]</span></details>`;
  }

  // Object
  const keys = Object.keys(value);
  if (keys.length === 0) return `<span class="json-bracket">{}</span>`;
  const items = keys.map((k, i) =>
    `<li><span class="json-key">${esc(JSON.stringify(k))}</span><span class="json-bracket">: </span>${renderJsonNode(value[k])}${i < keys.length - 1 ? '<span class="json-bracket">,</span>' : ''}</li>`
  ).join('');
  return `<details open><summary><span class="json-bracket">{</span><span class="json-preview">${keys.length} key${keys.length !== 1 ? 's' : ''}</span></summary><ul>${items}</ul><span class="json-bracket">}</span></details>`;
}

// Code / plain text — backed by CodeMirror for both view and edit modes
function buildTextPane(pane, toolbar, body, tab) {
  // Remove any previous CM instance for this tab (rebuilt on mode toggle)
  cmInstances.delete(tab.id);

  body.className = 'code-pane';
  body.innerHTML = '';

  const ext = TacPaths.extname(tab.path || '');
  const mode = CM_MODE_MAP[ext] ?? null;

  const cm = CodeMirror(body, {
    value: tab.content || '',
    mode,
    readOnly: !tab.editMode,
    lineNumbers: true,
    lineWrapping: true,
    tabSize: 2,
    indentUnit: 2,
    indentWithTabs: false,
    theme: 'default',
    extraKeys: tab.editMode ? { Tab: 'indentMore', 'Shift-Tab': 'indentLess' } : {},
  });

  cmInstances.set(tab.id, cm);

  if (tab.editMode) {
    const proxy = { get value() { return cm.getValue(); } };
    cm.on('change', () => {
      if (!tab.dirty) { tab.dirty = true; renderDirtyIndicator(toolbar, tab, proxy); }
    });
  }

  const editBtn = document.createElement('button');
  editBtn.className = 'toolbar-btn';
  editBtn.innerHTML = tab.editMode ? `${IC.eye} View` : `${IC.edit} Edit`;
  editBtn.onclick = async () => {
    if (tab.editMode) {
      const inst = cmInstances.get(tab.id);
      tab.content = inst ? inst.getValue() : tab.content;
      if (tab.dirty) { tab.dirty = false; await window.api.writeFile(tab.path, tab.content); }
    }
    tab.editMode = !tab.editMode;
    buildFilePane(pane, tab);
  };
  toolbar.appendChild(editBtn);

  // CM needs a refresh once it's visible in the DOM
  requestAnimationFrame(() => {
    const inst = cmInstances.get(tab.id);
    if (inst) { inst.refresh(); if (tab.editMode) inst.focus(); }
  });
}

// Relative images in rendered Markdown (![x](img/a.png)) load from the file's
// own folder, as on GitHub, not from the app's page
function resolveMarkdownImages(root, dir) {
  for (const img of root.querySelectorAll('img[src]')) {
    const src = img.getAttribute('src');
    if (/^[a-z][a-z0-9+.-]*:/i.test(src) || src.startsWith('/') || src.startsWith('#')) continue;
    let rel;
    try { rel = decodeURIComponent(src.split(/[?#]/)[0]); } catch { continue; }
    img.setAttribute('src', TacPaths.fileUrl(TacPaths.join(dir, rel)));
  }
}

// HTML previews waiting to hear that web content was blocked: path → [{ bar, show }]
const remoteBlockedListeners = new Map();
function onRemoteBlocked(filePath, bar, show) {
  const list = (remoteBlockedListeners.get(filePath) || []).filter(l => l.bar.isConnected);
  list.push({ bar, show });
  remoteBlockedListeners.set(filePath, list);
}
window.api.onPreviewRemoteBlocked(filePath => {
  for (const l of remoteBlockedListeners.get(filePath) || []) if (l.bar.isConnected) l.show();
});

// ── HTML preview pane ─────────────────────────────────────────────────────────
function buildHtmlPane(pane, toolbar, body, tab) {
  body.style.flex = '1';
  body.style.display = 'flex';
  body.style.flexDirection = 'column';
  body.style.overflow = 'hidden';

  if (tab.editMode) {
    // Source / edit mode — reuse CodeMirror text pane
    buildTextPane(pane, toolbar, body, tab);

    const previewBtn = document.createElement('button');
    previewBtn.className = 'toolbar-btn';
    previewBtn.innerHTML = `${IC.eye} Preview`;
    previewBtn.onclick = async () => {
      const inst = cmInstances.get(tab.id);
      tab.content = inst ? inst.getValue() : tab.content;
      if (tab.dirty) { tab.dirty = false; await window.api.writeFile(tab.path, tab.content); }
      tab.editMode = false;
      buildFilePane(pane, tab);
    };
    toolbar.insertBefore(previewBtn, toolbar.firstChild);
    return;
  }

  // Preview mode — a sandboxed iframe (no scripts) loading the file directly.
  // Main lets a frame load in this window only for a file allowed here. Web
  // content the file asks for (images, fonts, styles) is blocked until the user
  // presses Load remote content, for this preview only.
  const iframe = document.createElement('iframe');
  iframe.className = 'html-preview';
  iframe.sandbox = 'allow-same-origin allow-forms allow-popups';
  const bar = document.createElement('div');
  bar.className = 'remote-bar';
  bar.hidden = true;
  const note = document.createElement('span');
  note.textContent = 'This page asks for images, fonts or styles from the web, which are blocked. Loading them lets the file\'s author see it was opened.';
  const load = document.createElement('button');
  load.className = 'toolbar-btn remote-load';
  load.textContent = 'Load remote content';
  load.onclick = async () => {
    await window.api.previewRemote(tab.path, true);
    bar.hidden = true;
    iframe.src = TacPaths.fileUrl(tab.path);   // load it again, with web content
  };
  bar.append(note, load);
  body.appendChild(bar);
  onRemoteBlocked(tab.path, bar, () => { bar.hidden = false; });
  window.api.previewRemote(tab.path, false)
    .then(() => window.api.allowHtmlPreview(tab.path))
    .then(() => {
      iframe.src = TacPaths.fileUrl(tab.path);
      body.appendChild(iframe);
    });

  const sourceBtn = document.createElement('button');
  sourceBtn.className = 'toolbar-btn';
  sourceBtn.innerHTML = `${IC.edit} Source`;
  sourceBtn.onclick = () => { tab.editMode = true; buildFilePane(pane, tab); };
  toolbar.appendChild(sourceBtn);
}

// ── Image pane ────────────────────────────────────────────────────────────────
function buildImagePane(pane, toolbar, body, tab) {
  toolbar.remove(); // no toolbar for image view

  body.className = 'image-pane';

  const img = document.createElement('img');
  img.src = TacPaths.fileUrl(tab.path);
  img.alt = tab.title;
  img.className = 'image-preview';
  img.onerror = () => {
    body.innerHTML = `<p style="color:var(--color-on-surface-muted);text-align:center">
      Could not load image<br><span style="font-size:11px;opacity:0.6">${esc(tab.path)}</span></p>`;
  };
  body.appendChild(img);
}

// ── Terminal pane ─────────────────────────────────────────────────────────────
function buildTerminalPane(pane, tab) {
  pane.classList.add('terminal-pane');
  pane.innerHTML = '<div class="terminal-container"></div>';
  attachTerminal(pane.querySelector('.terminal-container'), tab.ptyId);
}

// Create an xterm.js terminal for a PTY inside container
function attachTerminal(container, ptyId) {
  if (typeof Terminal === 'undefined') {
    container.innerHTML = '<div class="loading" style="color:#aaa">xterm.js not loaded — run: npm run setup</div>';
    return;
  }

  const term = new Terminal({
    cursorBlink: true,
    cursorStyle: 'block',
    fontFamily: 'Menlo, Monaco, "Cascadia Code", "Courier New", monospace',
    fontSize: 13,
    lineHeight: 1.2,
    scrollback: 10000,
    theme: {
      background: '#1e1e1e', foreground: '#d4d4d4', cursor: '#d4d4d4',
      selectionBackground: 'rgba(255,255,255,0.25)',
      black: '#000000', red: '#cd3131', green: '#0dbc79', yellow: '#e5e510',
      blue: '#2472c8', magenta: '#bc3fbc', cyan: '#11a8cd', white: '#e5e5e5',
      brightBlack: '#666666', brightRed: '#f14c4c', brightGreen: '#23d18b',
      brightYellow: '#f5f543', brightBlue: '#3b8eea', brightMagenta: '#d670d6',
      brightCyan: '#29b8db', brightWhite: '#ffffff',
    },
  });

  const fitAddon = new FitAddon.FitAddon();
  term.loadAddon(fitAddon);

  term.onData(data => window.api.ptyWrite(ptyId, data));
  term.onResize(({ cols, rows }) => window.api.ptyResize(ptyId, cols, rows));

  // Store before open so setActiveTab's RAF can find it
  terminals.set(ptyId, { term, fitAddon });

  // Defer open until the pane is visible — xterm requires the container to have
  // real dimensions when open() is called. A tab created in the background
  // (session restore) opens its terminal the first time its pane is shown.
  const openIfVisible = () => {
    if (!container.offsetWidth || !container.offsetHeight) return false;
    term.open(container);
    fitAddon.fit();
    window.api.ptyResize(ptyId, term.cols, term.rows);
    new ResizeObserver(() => fitAddon.fit()).observe(container);
    return true;
  };
  requestAnimationFrame(() => {
    if (openIfVisible()) return;
    const ro = new ResizeObserver(() => { if (openIfVisible()) ro.disconnect(); });
    ro.observe(container);
  });
}

// ── Files opened from Finder ──────────────────────────────────────────────────
// Shown in the Build section, rendered (markdown opens in preview).
function openFileFromFinder(filePath) {
  document.querySelector('.nav-tab[data-section="build"]').click();
  openFileTab({ path: filePath, name: TacPaths.basename(filePath) });
}

// ── Open file tab ─────────────────────────────────────────────────────────────
async function openFileTab(entry, { activate = true } = {}) {
  console.log(`[app] openFileTab "${entry.path}"`);
  const existing = state.tabs.find(t => t.id === entry.path);
  if (existing) { if (activate) setActiveTab(existing.id); return; }

  const ext = TacPaths.extname(entry.path);
  const fileType = fileTypeFor(ext);

  const tab = {
    id: entry.path,
    type: 'file',
    fileType,
    title: entry.name,
    path: entry.path,
    content: null,
    editMode: false,
    dirty: false,
  };

  state.tabs.push(tab);
  syncTabContents();
  if (activate) setActiveTab(tab.id);
  else renderTabBar();
  updatePanelVisibility();

  if (fileType === 'image') {
    tab.content = ''; // rendered directly from path — no readFile needed
  } else {
    try {
      tab.content = await window.api.readFile(entry.path);
    } catch (e) {
      tab.content = `Error loading file: ${e.message}`;
    }
  }
  updateTabContent(tab.id);
}

// ── Open terminal tab ─────────────────────────────────────────────────────────
// Spawn a PTY in dir, falling back to the home folder if dir no longer exists
// (e.g. a cleaned-up temp dir). Returns { ptyId, cwd }, or null on failure.
async function spawnPty(dir) {
  let cwd = dir || window.api.homedir();
  try {
    const ptyId = await window.api.ptySpawn(cwd);
    console.log(`[app] ptySpawn → id=${ptyId}`);
    return { ptyId, cwd };
  } catch (e) {
    if (cwd === window.api.homedir()) {
      console.error('[app] ptySpawn failed:', e.message);
      return null;
    }
    try {
      cwd = window.api.homedir();
      const ptyId = await window.api.ptySpawn(cwd);
      console.log(`[app] ptySpawn fallback homedir → id=${ptyId}`);
      return { ptyId, cwd };
    } catch (e2) {
      console.error('[app] ptySpawn failed:', e2.message);
      return null;
    }
  }
}

async function openTerminalTab(dir, { input, activate = true } = {}) {
  console.log(`[app] openTerminalTab "${dir}"`);
  const spawned = await spawnPty(dir);
  if (!spawned) return null;
  const { ptyId, cwd } = spawned;
  if (input) window.api.ptyWrite(ptyId, input);

  const tab = {
    id: `terminal_${cwd}_${uid()}`,
    type: 'terminal',
    title: TacPaths.basename(cwd),
    ptyId,
    cwd,
  };

  state.tabs.push(tab);
  syncTabContents();
  if (activate) setActiveTab(tab.id);
  updatePanelVisibility();
  return tab;
}

// ── Open browser tab ──────────────────────────────────────────────────────────
async function openBrowserTab(initialUrl, { afterId, activate = true } = {}) {
  console.log('[app] openBrowserTab', initialUrl);
  const viewId = await window.api.browserCreate();
  console.log('[app] browserCreate → viewId=', viewId);
  const tab = newBrowserTab(`browser_${uid()}`, viewId, initialUrl);
  insertTab(state.tabs, tab, afterId);
  syncTabContents();
  if (activate) setActiveTab(tab.id);
  else renderTabBar();
  updatePanelVisibility();
  if (initialUrl) window.api.browserNavigate(viewId, initialUrl).catch(() => {});
  return tab;
}

function hostTitle(url) {
  try { return new URL(url).hostname || url; } catch { return url; }
}

function newBrowserTab(id, viewId, url) {
  return { id, type: 'browser', viewId, title: url ? hostTitle(url) : 'New Tab', url };
}

// A browser tab's title follows the page's host; a split tab keeps its own title
function setTabUrl(tab, url) {
  tab.url = url;
  if (tab.type === 'browser') tab.title = hostTitle(url);
}

// ── Open Chat + Preview tab ───────────────────────────────────────────────────
// A terminal (run `claude` in it) beside a preview browser, split by a divider.
// url: the preview's first page; input: typed into the terminal once it starts
async function createSplitTab(idPrefix, dir, { url = '', input } = {}) {
  const spawned = await spawnPty(dir);
  if (!spawned) return null;
  if (input) window.api.ptyWrite(spawned.ptyId, input);
  const viewId = await window.api.browserCreate();
  console.log(`[app] split tab: pty=${spawned.ptyId} view=${viewId} cwd="${spawned.cwd}"`);
  if (url) window.api.browserNavigate(viewId, url).catch(() => {});
  return {
    id: `${idPrefix}split_${uid()}`,
    type: 'split',
    title: 'Chat + Preview',
    ptyId: spawned.ptyId,
    viewId,
    url,
    cwd: spawned.cwd,
    // A split opened to run a given command (a board link, a resumed Claude) needs no help line
    startHint: !input,
  };
}

async function openSplitTab(dir, { url, input, activate = true } = {}) {
  const tab = await createSplitTab('', dir, { url, input });
  if (!tab) return null;
  state.tabs.push(tab);
  syncTabContents();
  if (activate) setActiveTab(tab.id);
  updatePanelVisibility();
  return tab;
}

// ── Browser pane ──────────────────────────────────────────────────────────────
// The WebContentsView is a native overlay managed by the main process.
// This pane only renders the toolbar; the placeholder div provides bounds.
function buildBrowserPane(pane, tab, onTitleChange = renderTabBar) {
  pane.classList.add('browser-pane');

  const toolbar = document.createElement('div');
  toolbar.className = 'viewer-toolbar browser-toolbar';
  toolbar.dataset.viewId = tab.viewId;
  pane.appendChild(toolbar);

  const navButton = (cls, icon, title, onClick) => {
    const b = document.createElement('button');
    b.className = `browser-nav-btn ${cls}`;
    b.innerHTML = icon;
    b.title = title;
    b.addEventListener('click', onClick);
    toolbar.appendChild(b);
    return b;
  };
  const back = navButton('browser-back', IC.back, 'Back', () => window.api.browserBack(tab.viewId));
  const forward = navButton('browser-forward', IC.forward, 'Forward', () => window.api.browserForward(tab.viewId));
  navButton('browser-reload', IC.reload, 'Reload', () => window.api.browserReload(tab.viewId));
  back.disabled = true;
  forward.disabled = true;

  const urlInput = document.createElement('input');
  urlInput.type = 'text';
  urlInput.className = 'browser-url-input';
  urlInput.value = tab.url || '';
  urlInput.placeholder = 'Enter a URL — a SharePoint or Google Docs link, or https://localhost:3000';
  urlInput.spellcheck = false;
  toolbar.appendChild(urlInput);

  navButton('browser-external', IC.external, 'Open in system browser', () => window.api.browserOpenExternal(tab.viewId));

  // Transparent placeholder — its bounding rect tells the main process where to position the view
  const placeholder = document.createElement('div');
  placeholder.className = 'browser-placeholder';
  pane.appendChild(placeholder);

  const navigate = async raw => {
    let url = raw.trim();
    if (!url) return;
    if (!/^[a-z][a-z0-9+\-.]*:\/\//i.test(url)) url = 'https://' + url;
    setTabUrl(tab, url);
    urlInput.value = url;
    onTitleChange();
    if (tab.viewId) window.api.browserNavigate(tab.viewId, url).catch(() => {});
  };

  urlInput.addEventListener('keydown', e => { if (e.key === 'Enter') navigate(urlInput.value); });
  urlInput.addEventListener('focus', () => urlInput.select());

  if (!tab.url && tab.type === 'browser') requestAnimationFrame(() => urlInput.focus());
}

// Reflect a navigation in the tab's toolbar (URL field, back/forward state)
function updateBrowserToolbar(viewId, { url, canGoBack, canGoForward }) {
  const toolbar = document.querySelector(`.browser-toolbar[data-view-id="${viewId}"]`);
  if (!toolbar) return;
  const input = toolbar.querySelector('.browser-url-input');
  if (input && url && document.activeElement !== input) input.value = url;
  if (typeof canGoBack === 'boolean') toolbar.querySelector('.browser-back').disabled = !canGoBack;
  if (typeof canGoForward === 'boolean') toolbar.querySelector('.browser-forward').disabled = !canGoForward;
}

// ── Chat + Preview pane ───────────────────────────────────────────────────────
// Left: the tab's terminal. Right: a browser pane whose placeholder positions
// the native view. Dragging the divider resizes both; the native view is hidden
// while dragging (it would swallow the mouse events) and shown at the end.
function buildSplitPane(pane, tab, { onTitleChange, reposition }) {
  pane.classList.add('split-pane');
  pane.innerHTML = `
    <div class="split-chat"><div class="terminal-container"></div></div>
    <div class="split-divider" title="Drag to resize"></div>
    <div class="split-preview"></div>`;
  const chat = pane.querySelector('.split-chat');
  const divider = pane.querySelector('.split-divider');
  const setRatio = ratio => { chat.style.flexBasis = `${(ratio * 100).toFixed(2)}%`; };
  setRatio(state.prefs.splitRatio ?? 0.4);

  attachTerminal(chat.querySelector('.terminal-container'), tab.ptyId);
  buildBrowserPane(pane.querySelector('.split-preview'), tab, onTitleChange);
  if (tab.startHint) addStartClaudeHint(chat, tab);

  divider.addEventListener('mousedown', e => {
    e.preventDefault();
    let ratio = state.prefs.splitRatio ?? 0.4;
    window.api.browserHide(tab.viewId);
    divider.classList.add('dragging');
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';

    const onMove = ev => {
      const r = pane.getBoundingClientRect();
      if (r.width < 1) return;
      ratio = Math.min(0.85, Math.max(0.15, (ev.clientX - r.left) / r.width));
      setRatio(ratio);
    };
    const onUp = () => {
      document.removeEventListener('mousemove', onMove);
      document.removeEventListener('mouseup', onUp);
      divider.classList.remove('dragging');
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
      terminals.get(tab.ptyId)?.fitAddon.fit();
      reposition();
      state.prefs.splitRatio = ratio;
      savePrefs();
    };
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onUp);
  });
}

// What to do in a new Chat + Preview: one line of help with a Start button,
// above the terminal, until Claude Code runs in it (checked every few seconds)
const START_HINT_POLL_MS = 3000;
function addStartClaudeHint(chat, tab) {
  const bar = document.createElement('div');
  bar.className = 'split-hint';
  const text = document.createElement('span');
  text.className = 'split-hint-text';
  text.textContent = 'Chat with Claude Code here. Pages it opens show on the right.';
  const start = document.createElement('button');
  start.className = 'split-hint-start';
  start.textContent = 'Start Claude here';
  const install = document.createElement('a');
  install.className = 'split-hint-link';
  install.href = 'https://code.claude.com/docs/en/setup';   // opens in the system browser
  install.textContent = 'Install Claude Code';
  bar.append(text, start, install);
  chat.prepend(bar);

  let timer = null;
  const done = () => {
    clearInterval(timer);
    if (!bar.isConnected) return;
    bar.remove();
    tab.startHint = false;
    const ti = terminals.get(tab.ptyId);
    if (ti) requestAnimationFrame(() => ti.fitAddon.fit());
  };
  start.addEventListener('click', () => {
    // Started with an ID the app makes, so a relaunch resumes this conversation
    tab.claudeSession = crypto.randomUUID();
    window.api.ptyWrite(tab.ptyId, `claude --session-id ${tab.claudeSession}\r`);
    scheduleSessionSave();
    done();
    terminals.get(tab.ptyId)?.term.focus();
  });
  timer = setInterval(async () => {
    if (!bar.isConnected) { clearInterval(timer); return; }
    const info = await window.api.ptyInfo([tab.ptyId]).catch(() => ({}));
    if (info[tab.ptyId]?.claude) done();
  }, START_HINT_POLL_MS);
}

// ── Position a browser view over its placeholder ───────────────────────────
function positionBrowserView(tab) {
  if (!tab?.viewId) return;
  const pane = findTabPane(tab.id);
  if (!pane || !pane.classList.contains('active')) return;
  const placeholder = pane.querySelector('.browser-placeholder');
  if (!placeholder) return;
  const r = placeholder.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return;
  window.api.browserShow(tab.viewId, { x: r.x, y: r.y, width: r.width, height: r.height });
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function parentOf(p) {
  // Split on both / and \, remove trailing separator, return everything up to last separator
  const parts = p.replace(/[/\\]+$/, '').split(/[/\\]/);
  parts.pop();
  return parts.join('/') || '/';
}

// ── File management helpers ────────────────────────────────────────────────────

async function doDeleteEntry(entryPath, isDir, section) {
  const result = await window.api.deleteEntry(entryPath, isDir);
  if (!result?.deleted) return;
  const sec = SECTIONS[section];
  if (sec) sec.navigateTo(sec.s.currentDir);
  else navigateTo(state.currentDir);
}

function startInlineRename({ path: entryPath, isDir, section }) {
  const sec = SECTIONS[section];
  const container = sec ? sec.el('file-list') : document.getElementById('file-list');
  if (!container) return;
  const basename = TacPaths.basename(entryPath);
  const dir = TacPaths.dirname(entryPath);

  let targetRow = null;
  for (const row of container.querySelectorAll('.file-row')) {
    if (row.dataset.path === entryPath) { targetRow = row; break; }
  }
  if (!targetRow) return;

  const nameEl = targetRow.querySelector('.file-row-name');
  if (!nameEl) return;

  const input = document.createElement('input');
  input.type = 'text';
  input.value = basename;
  input.className = 'inline-input';
  nameEl.replaceWith(input);

  if (!isDir) {
    const dot = basename.lastIndexOf('.');
    input.setSelectionRange(0, dot > 0 ? dot : basename.length);
  } else {
    input.select();
  }

  let done = false;

  const commit = async () => {
    if (done) return; done = true;
    const newName = input.value.trim();
    if (!newName || newName === basename) { rollback(); return; }
    const newPath = TacPaths.join(dir, newName);
    try {
      await window.api.renameEntry(entryPath, newPath);
      if (sec) sec.navigateTo(sec.s.currentDir);
      else navigateTo(state.currentDir);
    } catch (e) {
      done = false;
      alert(`Rename failed: ${e.message}`);
      input.focus();
    }
  };

  const rollback = () => { if (input.isConnected) input.replaceWith(nameEl); };

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter')  { e.preventDefault(); commit(); }
    if (e.key === 'Escape') { e.preventDefault(); done = true; rollback(); }
  });
  input.addEventListener('blur', () => { if (!done) { done = true; rollback(); } });
  input.focus();
}

async function startInlineCreate({ parentDir, createDir, section }) {
  const sec = SECTIONS[section];
  const navigateFn = sec ? (d => sec.navigateTo(d)) : navigateTo;
  const currentDir  = sec ? sec.s.currentDir : state.currentDir;
  const container   = sec ? sec.el('file-list') : document.getElementById('file-list');
  if (!container) return;

  if (currentDir !== parentDir) await navigateFn(parentDir);

  const row = document.createElement('div');
  row.className = 'file-row new-entry-row';

  const main = document.createElement('div');
  main.className = 'file-row-main';

  const iconEl = document.createElement('span');
  iconEl.className = 'file-row-icon';
  iconEl.innerHTML = createDir ? IC.folder : IC.fileText;
  iconEl.style.color = createDir ? 'var(--color-folder)' : 'var(--color-text-file)';
  main.appendChild(iconEl);

  const input = document.createElement('input');
  input.type = 'text';
  input.className = 'inline-input';
  input.placeholder = createDir ? 'folder-name' : 'file-name.md';
  main.appendChild(input);

  row.appendChild(main);
  container.insertBefore(row, container.firstChild);
  input.focus();

  let done = false;

  const commit = async () => {
    if (done) return; done = true;
    const name = input.value.trim();
    if (!name) { row.remove(); return; }
    const newPath = TacPaths.join(parentDir, name);
    try {
      if (createDir) await window.api.mkdir(newPath);
      else           await window.api.touch(newPath);
      navigateFn(parentDir);
    } catch (e) {
      done = false;
      alert(`Create failed: ${e.message}`);
      input.focus();
    }
  };

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter')  { e.preventDefault(); commit(); }
    if (e.key === 'Escape') { e.preventDefault(); done = true; row.remove(); }
  });
  input.addEventListener('blur', () => { if (!done) { done = true; row.remove(); } });
}

// ── FileBrowserSection ────────────────────────────────────────────────────────
// Shared file-browser implementation used by every top-level section except Build.

class FileBrowserSection {
  constructor(id, label) {
    this.id = id;
    this.label = label;
    this.prefix = `${id}:`;
    this.s = {
      currentDir: null, rootDir: null, entries: [],
      tabs: [], activeTabId: null,
      gitBranches: {}, gitScanGen: 0,
      initialized: false,
    };
    this.terminalPtyId = null;
    this._pane = null;
  }

  el(cls) {
    return this._pane ? this._pane.querySelector(`.fbs-${cls}`) : null;
  }

  // ── Prefs ─────────────────────────────────────────────────────────────────
  _getPrefs() {
    if (!state.prefs.sectionFolders) state.prefs.sectionFolders = {};
    if (!state.prefs.sectionFolders[this.id]) state.prefs.sectionFolders[this.id] = {};
    return state.prefs.sectionFolders[this.id];
  }

  getStarredFolder() { return this._getPrefs().folder ?? null; }

  // Point this section at a folder (a project's root), opening it at start (a
  // folder inside it): now if it's open, otherwise when it's first visited
  setRoot(dir, start = dir) {
    if (this.s.initialized) {
      this.s.rootDir = dir;
      this.navigateTo(start);
    } else {
      this._pendingRoot = dir;
      this._pendingStart = start;
    }
  }

  async toggleStar(path) {
    const p = this._getPrefs();
    p.folder = p.folder === path ? null : path;
    await savePrefs();
    this.renderSidebarHeader();
    this.renderStarredSection();
    this.renderFileList();
  }

  // ── Navigation ────────────────────────────────────────────────────────────
  async navigateTo(dir) {
    this.s.entries = visibleEntries(await window.api.listDir(dir));
    this.s.currentDir = dir;
    this.s.gitBranches = {};
    this.s.gitScanGen++;
    this._getPrefs().lastFolder = dir;
    await savePrefs();
    this.renderSidebarHeader();
    this.renderSidebarToolbar();
    this.renderStarredSection();
    this.renderFileList();
    if (this.getStarredFolder() === dir) this._scanGitBranches(this.s.entries, this.s.gitScanGen);
  }

  async _scanGitBranches(entries, gen) {
    const dirs = entries.filter(e => e.isDir);
    await Promise.all(dirs.map(async entry => {
      const branch = await window.api.gitBranch(entry.path);
      if (gen !== this.s.gitScanGen || !branch) return;
      this.s.gitBranches[entry.path] = branch;
      const badge = this.el('file-list')?.querySelector(`.git-badge[data-path="${entry.path.replace(/"/g, '\\"')}"]`);
      if (badge) {
        badge.innerHTML = `${IC.branch} <span>${esc(branch)}</span>`;
        badge.style.display = 'flex';
      }
    }));
  }

  // ── Sidebar header ────────────────────────────────────────────────────────
  renderSidebarHeader() {
    const dir = this.s.currentDir;
    const canGoUp = dir && this.s.rootDir && dir !== this.s.rootDir;
    const starred = dir && this.getStarredFolder() === dir;
    const name = dir ? TacPaths.basename(dir) : this.label;

    const header = this.el('sidebar-header');
    if (!header) return;
    header.innerHTML = '';

    const iconSpan = document.createElement('span');
    iconSpan.className = 'sidebar-header-icon';
    iconSpan.innerHTML = IC.folderOpen;
    header.appendChild(iconSpan);

    const nameSpan = document.createElement('span');
    nameSpan.className = 'sidebar-header-name';
    nameSpan.title = dir || '';
    nameSpan.textContent = name;
    header.appendChild(nameSpan);

    if (canGoUp) {
      const btn = document.createElement('button');
      btn.className = 'icon-btn';
      btn.title = 'Go up';
      btn.innerHTML = IC.arrowUp;
      btn.onclick = () => this.navigateTo(parentOf(dir));
      header.appendChild(btn);
    }

    if (dir) {
      const btn = document.createElement('button');
      btn.className = `icon-btn${starred ? ' active' : ''}`;
      btn.title = starred ? `Remove ${this.label} folder` : `Set as ${this.label} folder`;
      btn.innerHTML = starred ? IC.starOn : IC.starOff;
      btn.onclick = () => this.toggleStar(dir);
      header.appendChild(btn);
    }

    const changeBtn = document.createElement('button');
    changeBtn.className = 'icon-btn';
    changeBtn.title = 'Change folder';
    changeBtn.innerHTML = IC.changeRoot;
    changeBtn.onclick = async () => {
      const picked = await window.api.openFolder(this.s.rootDir ?? window.api.homedir());
      if (!picked) return;
      this.s.rootDir = picked;
      await this.navigateTo(picked);
    };
    header.appendChild(changeBtn);
  }

  // ── Sidebar toolbar ───────────────────────────────────────────────────────
  renderSidebarToolbar() {
    const toolbar = this.el('sidebar-toolbar');
    if (!toolbar) return;
    toolbar.innerHTML = '';
    const dir = this.s.currentDir;
    if (!dir) return;

    const newFileBtn = document.createElement('button');
    newFileBtn.className = 'sidebar-toolbar-btn';
    newFileBtn.title = 'New file in current folder';
    newFileBtn.innerHTML = `${IC.newFile} <span>New File</span>`;
    newFileBtn.onclick = () => startInlineCreate({ parentDir: dir, createDir: false, section: this.id });
    toolbar.appendChild(newFileBtn);

    const newFolderBtn = document.createElement('button');
    newFolderBtn.className = 'sidebar-toolbar-btn';
    newFolderBtn.title = 'New folder in current folder';
    newFolderBtn.innerHTML = `${IC.newFolder} <span>New Folder</span>`;
    newFolderBtn.onclick = () => startInlineCreate({ parentDir: dir, createDir: true, section: this.id });
    toolbar.appendChild(newFolderBtn);
  }

  // ── Starred section ───────────────────────────────────────────────────────
  renderStarredSection() {
    const sec = this.el('starred-section');
    if (!sec) return;
    sec.innerHTML = '';
    const folder = this.getStarredFolder();
    if (!folder) return;

    const label = document.createElement('div');
    label.className = 'starred-label';
    label.textContent = `${this.label} Folder`;
    sec.appendChild(label);

    const row = document.createElement('div');
    row.className = `starred-row${this.s.currentDir === folder ? ' active' : ''}`;
    row.innerHTML = `<span style="color:var(--color-star);flex-shrink:0">${IC.starOn}</span>
      <span class="starred-row-name" title="${esc(folder)}">${esc(TacPaths.basename(folder))}</span>`;

    const removeBtn = document.createElement('button');
    removeBtn.className = 'icon-btn';
    removeBtn.title = `Remove ${this.label} folder`;
    removeBtn.innerHTML = IC.close;
    removeBtn.style.cssText = 'width:18px;height:18px;opacity:0.5';
    removeBtn.onclick = e => { e.stopPropagation(); this.toggleStar(folder); };
    row.appendChild(removeBtn);

    row.onclick = () => { this.s.rootDir = folder; this.navigateTo(folder); };
    sec.appendChild(row);

    const div = document.createElement('div');
    div.className = 'starred-divider';
    sec.appendChild(div);
  }

  // ── File list ─────────────────────────────────────────────────────────────
  renderFileList() {
    const container = this.el('file-list');
    if (!container) return;
    container.innerHTML = '';
    for (const entry of this.s.entries) {
      container.appendChild(this.buildFileRow(entry));
    }
  }

  buildFileRow(entry) {
    const { path, name, isDir } = entry;
    const ext = TacPaths.extname(path);
    const isStarredFolder = isDir && this.getStarredFolder() === path;
    const selected = !isDir && `${this.prefix}${path}` === this.s.activeTabId;

    const row = document.createElement('div');
    row.className = `file-row${selected ? ' selected' : ''}`;
    row.dataset.path = path;
    row.addEventListener('contextmenu', e => {
      e.preventDefault();
      window.api.showContextMenu(path, isDir, this.id);
    });

    const main = document.createElement('div');
    main.className = 'file-row-main';

    const iconEl = document.createElement('span');
    iconEl.className = 'file-row-icon';
    if (isDir) {
      iconEl.innerHTML = IC.folder;
      iconEl.style.color = 'var(--color-folder)';
    } else if (ext === '.md') {
      iconEl.innerHTML = IC.fileMd;
      iconEl.style.color = 'var(--color-md)';
    } else if (ext === '.json') {
      iconEl.innerHTML = IC.fileJson;
      iconEl.style.color = 'var(--color-json)';
    } else if (IMAGE_EXTS.has(ext)) {
      iconEl.innerHTML = IC.fileImg;
      iconEl.style.color = 'var(--color-image)';
    } else if (HTML_EXTS.has(ext)) {
      iconEl.innerHTML = IC.fileHtml;
      iconEl.style.color = 'var(--color-html)';
    } else {
      iconEl.innerHTML = IC.fileText;
      iconEl.style.color = 'var(--color-text-file)';
    }
    main.appendChild(iconEl);

    const nameEl = document.createElement('span');
    nameEl.className = 'file-row-name';
    nameEl.title = path;
    nameEl.textContent = name;
    main.appendChild(nameEl);

    if (isDir) {
      if (isStarredFolder) {
        const starAlways = document.createElement('button');
        starAlways.className = 'file-row-star-always';
        starAlways.title = `Remove ${this.label} folder`;
        starAlways.innerHTML = IC.starOn;
        starAlways.onclick = e => { e.stopPropagation(); this.toggleStar(path); };
        main.appendChild(starAlways);
      }

      const actions = document.createElement('div');
      actions.className = 'file-row-actions';

      const newFileBtn = document.createElement('button');
      newFileBtn.className = 'file-row-action';
      newFileBtn.title = 'New file here';
      newFileBtn.innerHTML = IC.newFile;
      newFileBtn.onclick = e => { e.stopPropagation(); startInlineCreate({ parentDir: path, createDir: false, section: this.id }); };
      actions.appendChild(newFileBtn);

      const starBtn = document.createElement('button');
      starBtn.className = `file-row-action star${isStarredFolder ? ' starred' : ''}`;
      starBtn.title = isStarredFolder ? `Remove ${this.label} folder` : `Set as ${this.label} folder`;
      starBtn.innerHTML = isStarredFolder ? IC.starOn : IC.starOff;
      starBtn.onclick = e => { e.stopPropagation(); this.toggleStar(path); };
      actions.appendChild(starBtn);

      const trashBtn = document.createElement('button');
      trashBtn.className = 'file-row-action danger';
      trashBtn.title = 'Delete folder';
      trashBtn.innerHTML = IC.trash;
      trashBtn.onclick = e => { e.stopPropagation(); doDeleteEntry(path, true, this.id); };
      actions.appendChild(trashBtn);

      main.appendChild(actions);

      if (!isStarredFolder) {
        const chev = document.createElement('span');
        chev.className = 'file-row-chevron';
        chev.innerHTML = IC.chevron;
        main.appendChild(chev);
      }

      row.onclick = () => this.navigateTo(path);
    } else {
      const actions = document.createElement('div');
      actions.className = 'file-row-actions';

      const renameBtn = document.createElement('button');
      renameBtn.className = 'file-row-action';
      renameBtn.title = 'Rename';
      renameBtn.innerHTML = IC.edit;
      renameBtn.onclick = e => { e.stopPropagation(); startInlineRename({ path, isDir: false, section: this.id }); };
      actions.appendChild(renameBtn);

      const trashBtn = document.createElement('button');
      trashBtn.className = 'file-row-action danger';
      trashBtn.title = 'Delete file';
      trashBtn.innerHTML = IC.trash;
      trashBtn.onclick = e => { e.stopPropagation(); doDeleteEntry(path, false, this.id); };
      actions.appendChild(trashBtn);

      main.appendChild(actions);

      row.onclick = () => this.openFileTab(entry);
    }

    row.appendChild(main);

    if (isDir) {
      const badge = document.createElement('div');
      badge.className = 'git-badge';
      badge.dataset.path = path;
      const branch = this.s.gitBranches[path];
      if (branch) {
        badge.innerHTML = `${IC.branch} <span>${esc(branch)}</span>`;
      } else {
        badge.style.display = 'none';
      }
      row.appendChild(badge);
    }

    return row;
  }

  // ── Tab system ────────────────────────────────────────────────────────────
  // auto: chosen by the app (restore, closing a tab, showing the Status tab),
  // not by the user, so it doesn't count as leaving the Status tab
  setActiveTab(id, { auto = false } = {}) {
    this.s.activeTabId = id;
    if (!auto && id !== this.homeTabId) this.movedFromHome = true;
    scheduleSessionSave();
    this.renderTabBar();
    this.el('tab-content')?.querySelectorAll('.tab-pane').forEach(pane => {
      pane.classList.toggle('active', pane.dataset.tabId === id);
    });
    for (const tab of this.s.tabs) {
      if (tab.id === id && tab.ptyId != null) {
        const ti = terminals.get(tab.ptyId);
        if (ti) requestAnimationFrame(() => { ti.fitAddon.fit(); if (!auto) ti.term.focus(); });
      }
      if (!tab.viewId) continue;
      if (tab.id === id) requestAnimationFrame(() => this._positionBrowserView(tab));
      else window.api.browserHide(tab.viewId);
    }
    this.renderFileList();
  }

  _positionBrowserView(tab) {
    if (!tab?.viewId) return;
    const content = this.el('tab-content');
    if (!content) return;
    const pane = content.querySelector(`.tab-pane[data-tab-id="${tab.id}"]`) ||
      [...content.querySelectorAll('.tab-pane')].find(p => p.dataset.tabId === tab.id);
    if (!pane || !pane.classList.contains('active')) return;
    const placeholder = pane.querySelector('.browser-placeholder');
    if (!placeholder) return;
    const r = placeholder.getBoundingClientRect();
    if (r.width < 1 || r.height < 1) return;
    window.api.browserShow(tab.viewId, { x: r.x, y: r.y, width: r.width, height: r.height });
  }

  closeTab(id, { force = false } = {}) {
    const idx = this.s.tabs.findIndex(t => t.id === id);
    if (idx < 0) return;
    const tab = this.s.tabs[idx];
    if (tab.pinned && !force) return;
    if (tab.path) window.api.unwatchFile(tab.path);
    disposeTabResources(tab);
    const editor = toastEditorInstances.get(id);
    if (editor) { try { editor.destroy(); } catch { } toastEditorInstances.delete(id); }
    cmInstances.delete(id);
    const content = this.el('tab-content');
    if (content) {
      for (const p of content.querySelectorAll('.tab-pane')) {
        if (p.dataset.tabId === id) { p.remove(); break; }
      }
    }
    this.s.tabs.splice(idx, 1);
    scheduleSessionSave();
    if (this.s.activeTabId === id) {
      const next = this.s.tabs[idx < this.s.tabs.length ? idx : this.s.tabs.length - 1];
      this.s.activeTabId = next?.id ?? null;
    }
    this.renderTabBar();
    if (this.s.activeTabId) this.setActiveTab(this.s.activeTabId, { auto: true });
    this.updatePanelVisibility();
  }

  updatePanelVisibility() {
    const hasTabs = this.s.tabs.length > 0;
    const bar = this.el('tab-bar');
    const divider = this.el('tab-bar-divider');
    const empty = this.el('empty-state');
    if (bar) bar.hidden = false;
    if (divider) divider.hidden = false;
    if (empty) empty.style.display = hasTabs ? 'none' : 'flex';
  }

  renderTabBar() {
    const bar = this.el('tab-bar');
    if (!bar) return;
    clearTabAddMenus(bar);
    bar.innerHTML = '';

    for (const tab of this.s.tabs) {
      const isActive = tab.id === this.s.activeTabId;
      const isBrowser = tab.type === 'browser';
      const isSplit = tab.type === 'split';
      const isHome = tab.type === 'home';
      const chip = document.createElement('div');
      chip.className = `tab-chip${isActive ? ' active' : ''} ${isHome ? 'home-tab' : isSplit ? 'split-tab' : isBrowser ? 'browser-tab' : 'file-tab'}`;
      chip.title = isHome ? 'Status board' : (tab.path || tab.url || tab.title);

      const iconSpan = document.createElement('span');
      iconSpan.className = 'tab-icon';
      if (isHome) {
        iconSpan.innerHTML = IC.home;
        iconSpan.style.color = 'var(--color-primary)';
      } else if (isSplit) {
        iconSpan.innerHTML = IC.split;
        iconSpan.style.color = 'var(--color-primary)';
      } else if (isBrowser) {
        iconSpan.innerHTML = IC.browser;
        iconSpan.style.color = 'var(--color-primary)';
      } else {
        const ext = TacPaths.extname(tab.path || '');
        if (ext === '.md')         { iconSpan.innerHTML = IC.fileMd;   iconSpan.style.color = 'var(--color-md)'; }
        else if (ext === '.json')  { iconSpan.innerHTML = IC.fileJson; iconSpan.style.color = 'var(--color-json)'; }
        else if (IMAGE_EXTS.has(ext)) { iconSpan.innerHTML = IC.fileImg; iconSpan.style.color = 'var(--color-image)'; }
        else if (HTML_EXTS.has(ext))  { iconSpan.innerHTML = IC.fileHtml; iconSpan.style.color = 'var(--color-html)'; }
        else { iconSpan.innerHTML = IC.fileText; iconSpan.style.color = 'var(--color-text-file)'; }
      }
      chip.appendChild(iconSpan);

      const titleSpan = document.createElement('span');
      titleSpan.className = 'tab-title';
      titleSpan.textContent = tab.title;
      chip.appendChild(titleSpan);

      if (!tab.pinned) {
        const closeBtn = document.createElement('button');
        closeBtn.className = 'tab-close';
        closeBtn.innerHTML = IC.close;
        closeBtn.title = 'Close tab';
        closeBtn.onclick = e => { e.stopPropagation(); this.closeTab(tab.id); };
        chip.appendChild(closeBtn);
      }

      chip.onclick = () => this.setActiveTab(tab.id);
      bar.appendChild(chip);
    }

    bar.appendChild(buildTabAddButton(bar, {
      onNewFile: async () => {
        const picked = await window.api.openFile(this.s.currentDir || window.api.homedir());
        if (!picked) return;
        this.openFileTab({ path: picked, name: TacPaths.basename(picked) });
      },
      onNewBrowser: () => this.openBrowserTab(''),
      onNewSplit: () => this.openSplitTab(),
      // FBS sections have a built-in bottom terminal panel — no tab terminal needed
      onOpen: () => {
        for (const t of this.s.tabs) { if (t.viewId) window.api.browserHide(t.viewId); }
      },
      onClose: () => {
        const active = this.s.tabs.find(t => t.id === this.s.activeTabId);
        if (active?.viewId) requestAnimationFrame(() => this._positionBrowserView(active));
      },
    }));
  }

  syncTabContents() {
    const container = this.el('tab-content');
    if (!container) return;
    const existing = new Map();
    for (const pane of container.querySelectorAll('.tab-pane')) {
      existing.set(pane.dataset.tabId, pane);
    }
    const currentIds = new Set(this.s.tabs.map(t => t.id));
    for (const [id, pane] of existing) {
      if (!currentIds.has(id)) pane.remove();
    }
    for (const tab of this.s.tabs) {
      if (!existing.has(tab.id)) {
        const pane = document.createElement('div');
        pane.className = 'tab-pane';
        pane.dataset.tabId = tab.id;
        container.appendChild(pane);
        if (tab.type === 'browser') buildBrowserPane(pane, tab, () => this.renderTabBar());
        else if (tab.type === 'home') buildHomePane(pane, tab, this);
        else if (tab.type === 'split') buildSplitPane(pane, tab, { onTitleChange: () => this.renderTabBar(), reposition: () => this._positionBrowserView(tab) });
        else buildFilePane(pane, tab);
      }
    }
  }

  async openBrowserTab(initialUrl, { afterId, activate = true } = {}) {
    const viewId = await window.api.browserCreate();
    const tab = newBrowserTab(`${this.prefix}browser_${uid()}`, viewId, initialUrl);
    insertTab(this.s.tabs, tab, afterId);
    this.syncTabContents();
    if (activate) this.setActiveTab(tab.id);
    else this.renderTabBar();
    this.updatePanelVisibility();
    if (initialUrl) window.api.browserNavigate(viewId, initialUrl).catch(() => {});
    return tab;
  }

  async openSplitTab(dir, { url, input, activate = true } = {}) {
    const tab = await createSplitTab(this.prefix, dir || this.s.currentDir, { url, input });
    if (!tab) return null;
    this.s.tabs.push(tab);
    this.syncTabContents();
    if (activate) this.setActiveTab(tab.id);
    else this.renderTabBar();
    this.updatePanelVisibility();
    return tab;
  }

  async openFileTab(entry, { activate = true } = {}) {
    const tabId = `${this.prefix}${entry.path}`;
    const existing = this.s.tabs.find(t => t.id === tabId);
    if (existing) { if (activate) this.setActiveTab(tabId); return; }

    const ext = TacPaths.extname(entry.path);
    const fileType = fileTypeFor(ext);

    const tab = {
      id: tabId, type: 'file', fileType,
      title: entry.name, path: entry.path,
      content: null, editMode: false, dirty: false,
    };

    this.s.tabs.push(tab);
    this.syncTabContents();
    if (activate) this.setActiveTab(tabId);
    else this.renderTabBar();
    this.updatePanelVisibility();

    if (fileType === 'image') {
      tab.content = '';
    } else {
      try {
        tab.content = await window.api.readFile(entry.path);
      } catch (e) {
        tab.content = `Error loading file: ${e.message}`;
      }
    }

    const content = this.el('tab-content');
    if (content) {
      for (const pane of content.querySelectorAll('.tab-pane')) {
        if (pane.dataset.tabId === tabId) { buildFilePane(pane, tab); break; }
      }
    }

    if (fileType !== 'image') window.api.watchFile(entry.path);
  }

  // ── Terminal ──────────────────────────────────────────────────────────────
  async initTerminal() {
    if (this.terminalPtyId !== null) return;
    const cwd = this.s.currentDir || window.api.homedir();
    try {
      this.terminalPtyId = await window.api.ptySpawn(cwd);
    } catch (e) {
      console.error(`[${this.id}] terminal spawn failed:`, e.message);
      const c = this.el('terminal-container');
      if (c) c.innerHTML = '<div class="loading" style="color:#aaa">Terminal unavailable</div>';
      return;
    }

    const container = this.el('terminal-container');
    if (!container) return;

    const term = new Terminal({
      cursorBlink: true, cursorStyle: 'block',
      fontFamily: 'Menlo, Monaco, "Cascadia Code", "Courier New", monospace',
      fontSize: 13, lineHeight: 1.2, scrollback: 10000,
      theme: {
        background: '#1e1e1e', foreground: '#d4d4d4', cursor: '#d4d4d4',
        selectionBackground: 'rgba(255,255,255,0.25)',
        black: '#000000', red: '#cd3131', green: '#0dbc79', yellow: '#e5e510',
        blue: '#2472c8', magenta: '#bc3fbc', cyan: '#11a8cd', white: '#e5e5e5',
        brightBlack: '#666666', brightRed: '#f14c4c', brightGreen: '#23d18b',
        brightYellow: '#f5f543', brightBlue: '#3b8eea', brightMagenta: '#d670d6',
        brightCyan: '#29b8db', brightWhite: '#ffffff',
      },
    });

    const fitAddon = new FitAddon.FitAddon();
    term.loadAddon(fitAddon);

    term.onData(data => window.api.ptyWrite(this.terminalPtyId, data));
    term.onResize(({ cols, rows }) => window.api.ptyResize(this.terminalPtyId, cols, rows));
    terminals.set(this.terminalPtyId, { term, fitAddon });

    requestAnimationFrame(() => {
      term.open(container);
      fitAddon.fit();
      window.api.ptyResize(this.terminalPtyId, term.cols, term.rows);
      new ResizeObserver(() => fitAddon.fit()).observe(container);
    });
  }

  initSplitHandle() {
    const handle = this.el('split-handle');
    const termArea = this.el('terminal-area');
    if (!handle || !termArea) return;

    let dragging = false, startY = 0, startH = 0;

    handle.addEventListener('mousedown', e => {
      dragging = true; startY = e.clientY; startH = termArea.offsetHeight;
      document.body.style.cursor = 'row-resize';
      document.body.style.userSelect = 'none';
      e.preventDefault();
    });

    document.addEventListener('mousemove', e => {
      if (!dragging) return;
      const newH = Math.max(80, Math.min(600, startH + (startY - e.clientY)));
      termArea.style.height = `${newH}px`;
      if (this.terminalPtyId !== null) {
        const ti = terminals.get(this.terminalPtyId);
        if (ti) ti.fitAddon.fit();
      }
    });

    document.addEventListener('mouseup', () => {
      if (!dragging) return;
      dragging = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    });
  }

  // ── DOM generation ────────────────────────────────────────────────────────
  buildDOM() {
    const pane = document.getElementById(`section-${this.id}`);
    if (!pane) return;
    this._pane = pane;
    pane.innerHTML = `
      <div class="fbs-sidebar">
        <div class="fbs-sidebar-header"></div>
        <div class="divider-h"></div>
        <div class="fbs-sidebar-toolbar sidebar-toolbar"></div>
        <div class="fbs-sidebar-body">
          <div class="fbs-starred-section"></div>
          <div class="fbs-file-list"></div>
        </div>
      </div>
      <div class="divider-v"></div>
      <div class="fbs-right-panel">
        <div class="fbs-file-area">
          <div class="fbs-tab-bar"></div>
          <div class="divider-h fbs-tab-bar-divider"></div>
          <div class="fbs-tab-content">
            <div class="fbs-empty-state section-intro"></div>
          </div>
        </div>
        <div class="fbs-split-handle"></div>
        <div class="fbs-terminal-area">
          <div class="fbs-terminal-header"><span>Terminal</span></div>
          <div class="fbs-terminal-container"></div>
        </div>
      </div>`;
    renderSectionIntro(this.el('empty-state'), this.id, { terminal: true });
  }

  // ── Init / visibility ─────────────────────────────────────────────────────
  async init() {
    if (this.s.initialized) return;
    this.s.initialized = true;
    this.buildDOM();
    const p = this._getPrefs();
    const startDir = this._pendingRoot || p.folder || p.lastFolder || window.api.homedir();
    const openAt = (this._pendingRoot && this._pendingStart) || startDir;
    this._pendingRoot = null;
    this._pendingStart = null;
    this.s.rootDir = startDir;
    await this.navigateTo(openAt);
    this.renderTabBar();
    this.updatePanelVisibility();
    this.initSplitHandle();
    await this.initTerminal();
    await this.restoreSession();
    this.ready = true;
    await this.ensureHome();
  }

  get homeTabId() { return `${this.prefix}home`; }

  // The pinned Status tab: present first when this section has a status board
  // configured (prefs.sectionHome), removed when it hasn't. Shown on each visit
  // unless the user has moved to another tab in this section this session.
  async ensureHome() {
    if (this._homeBusy) return this._homeBusy;
    this._homeBusy = (async () => {
      const cfg = homeConfig(this.id);
      let tab = this.s.tabs.find(t => t.type === 'home');
      if (!cfg) {
        if (tab) this.closeTab(tab.id, { force: true });
        return;
      }
      if (!tab) {
        const viewId = await window.api.browserCreate({ home: this.id });
        tab = { id: this.homeTabId, type: 'home', title: 'Status', pinned: true, viewId, url: '', mode: 'all', pages: {}, lastRun: {} };
        this.s.tabs.unshift(tab);
        this.syncTabContents();
        this.updatePanelVisibility();
      }
      if (!this.movedFromHome || this.s.activeTabId === tab.id) this.setActiveTab(tab.id, { auto: true });
      else this.renderTabBar();
      showHome(this, tab);
    })().finally(() => { this._homeBusy = null; });
    return this._homeBusy;
  }

  // Reopen this section's tabs from the saved session (once, on first visit)
  async restoreSession() {
    const saved = sessionState.saved?.sections[this.id];
    if (saved && saved.tabs.length) {
      const active = await restoreEntries(this.id, saved, {
        file: async p => {
          await this.openFileTab({ path: p, name: TacPaths.basename(p) }, { activate: false });
          return this.s.tabs.find(t => t.id === `${this.prefix}${p}`);
        },
        browser: url => this.openBrowserTab(url, { activate: false }),
        split: (cwd, url, input) => this.openSplitTab(cwd, { url, input, activate: false }),
      });
      if (active) this.setActiveTab(active.id, { auto: true });
    }
    this.sessionRestored = true;
    scheduleSessionSave();
  }

  onVisible() {
    if (this.ready) this.ensureHome();
    if (this.terminalPtyId !== null) {
      const ti = terminals.get(this.terminalPtyId);
      if (ti) requestAnimationFrame(() => ti.fitAddon.fit());
    }
    const active = this.s.tabs.find(t => t.id === this.s.activeTabId);
    if (active?.ptyId != null) {
      const ti = terminals.get(active.ptyId);
      if (ti) requestAnimationFrame(() => ti.fitAddon.fit());
    }
    if (active?.viewId) requestAnimationFrame(() => this._positionBrowserView(active));
  }
}

// Section instances — created at module load, initialised lazily on first visit
const SECTIONS = Object.fromEntries([
  ['ideas',   'Ideas'],
  ['design',  'Design'],
  ['plan',    'Plan & Track'],
  ['test',    'Test'],
  ['deploy',  'Deploy'],
  ['operate', 'Operate'],
  ['promote', 'Promote'],
].map(([id, label]) => [id, new FileBrowserSection(id, label)]));

// The tab that owns a native web view, with its tab system's bar and opener
function findViewOwner(viewId) {
  const buildTab = state.tabs.find(t => t.viewId === viewId);
  if (buildTab) return { tab: buildTab, renderTabBar, openBrowserTab };
  for (const sec of Object.values(SECTIONS)) {
    const tab = sec.s.tabs.find(t => t.viewId === viewId);
    if (tab) return { tab, renderTabBar: () => sec.renderTabBar(), openBrowserTab: url => sec.openBrowserTab(url) };
  }
  return null;
}

// ── Section home: a status board pinned first in a section ───────────────────
// Configured per section in prefs.sectionHome (see docs). The page shows at
// once; the refresh command runs in main in the background and the page
// reloads when it finishes. Automatic refreshes run at most every 2 minutes
// per view; the Refresh button always runs one.
const HOME_THROTTLE_MS = 2 * 60 * 1000;

function homeConfig(sectionId) {
  return (state.prefs.sectionHome || {})[sectionId] || null;
}

const hhmm = d => d.toTimeString().slice(0, 5);

function buildHomePane(pane, tab, sec) {
  pane.classList.add('browser-pane', 'home-pane');
  pane.innerHTML = `
    <div class="viewer-toolbar home-toolbar">
      <div class="home-mode" role="group">
        <button type="button" class="home-mode-btn" data-mode="all">All projects</button>
        <button type="button" class="home-mode-btn" data-mode="project">This project</button>
      </div>
      <span class="home-status"></span>
      <span class="home-note" hidden></span>
      <button type="button" class="browser-nav-btn home-refresh" title="Refresh">${IC.reload}<span>Refresh</span></button>
    </div>
    <div class="home-error" hidden><pre></pre></div>
    <div class="browser-placeholder"></div>`;
  for (const b of pane.querySelectorAll('.home-mode-btn')) {
    b.addEventListener('click', () => {
      if (b.disabled || tab.mode === b.dataset.mode) return;
      tab.mode = b.dataset.mode;
      showHome(sec, tab);
    });
  }
  pane.querySelector('.home-refresh').addEventListener('click', () => showHome(sec, tab, { force: true }));
  updateHomeToolbar(sec, tab);
}

function homePane(sec, tab) {
  return [...(sec.el('tab-content')?.querySelectorAll('.tab-pane') || [])].find(p => p.dataset.tabId === tab.id) || null;
}

function updateHomeToolbar(sec, tab) {
  const pane = homePane(sec, tab);
  if (!pane) return;
  const cfg = homeConfig(sec.id) || {};
  const root = activeProject()?.root;
  const canProject = !!(cfg.projectRefresh && root);
  const canAll = !!(cfg.page || cfg.refresh);
  if (tab.mode === 'project' && !canProject && canAll) tab.mode = 'all';
  if (tab.mode === 'all' && !canAll && canProject) tab.mode = 'project';
  for (const b of pane.querySelectorAll('.home-mode-btn')) {
    b.classList.toggle('active', b.dataset.mode === tab.mode);
    if (b.dataset.mode === 'project') {
      b.disabled = !canProject;
      b.title = !cfg.projectRefresh ? 'No project command is set' : !root ? 'Choose a project first' : `Status of ${activeProject().title}`;
    }
    if (b.dataset.mode === 'all') b.disabled = !canAll;
  }
  const key = homeKey(tab);
  const status = pane.querySelector('.home-status');
  status.textContent = tab.actionRunning ? 'Running action…' : tab.running === key ? 'Refreshing…' : tab.lastRun[key] ? `updated ${hhmm(new Date(tab.lastRun[key]))}` : '';
  pane.querySelector('.home-refresh').disabled = tab.running === key;
}

function showHomeError(sec, tab, message) {
  const pane = homePane(sec, tab);
  if (!pane) return;
  const box = pane.querySelector('.home-error');
  box.hidden = !message;
  box.querySelector('pre').textContent = message || '';
  if (sec.s.activeTabId === tab.id) requestAnimationFrame(() => sec._positionBrowserView(tab));
}

function homeKey(tab) {
  return tab.mode === 'project' ? `project:${activeProject()?.root || ''}` : 'all';
}

// Always load by URL, never reload: the first load can fail because the page
// hasn't been rendered yet, and reloading a failed load reloads the error page.
function navigateHome(tab, url) {
  if (!url) return;
  window.api.browserNavigate(tab.viewId, url).catch(() => {});
  tab.url = url;
}

// Show the page for the tab's current mode now, then refresh it in the
// background and reload. A background refresh doesn't pull the view back if the
// user has followed a link to some other page; Refresh (force) always does.
async function showHome(sec, tab, { force = false } = {}) {
  const cfg = homeConfig(sec.id);
  if (!cfg) return;
  updateHomeToolbar(sec, tab);
  const key = homeKey(tab);
  const root = activeProject()?.root || null;
  const known = tab.mode === 'project' ? tab.pages[key] : cfg.page;
  if (tab.shownKey !== key) {
    tab.shownKey = key;
    tab.boardUrl = known || null;
    if (known) navigateHome(tab, known);
  }

  const last = tab.lastRun[key] || 0;
  if (tab.running === key || (!force && Date.now() - last < HOME_THROTTLE_MS)) return;
  tab.running = key;
  updateHomeToolbar(sec, tab);
  let res;
  try {
    res = await window.api.homeRefresh({ section: sec.id, mode: tab.mode, root });
  } catch (err) {
    res = { ok: false, error: String(err?.message || err) };
  }
  tab.running = null;
  tab.lastRun[key] = Date.now();
  if (res.ok && res.url) {
    if (tab.mode === 'project') tab.pages[key] = res.url;
    const stillHere = homeKey(tab) === key;
    const atBoard = !tab.url || !tab.boardUrl || tab.url === tab.boardUrl || tab.url === res.url;
    if (stillHere && (force || atBoard)) {
      tab.boardUrl = res.url;
      navigateHome(tab, res.url);
    }
    showHomeError(sec, tab, null);
  } else {
    showHomeError(sec, tab, res.error || 'The refresh failed.');
  }
  updateHomeToolbar(sec, tab);
}

function sectionLabel(id) {
  return SECTIONS[id]?.label || id;
}

const homeDialog = { open: false };

function openHomeDialog(sectionId) {
  if (homeDialog.open || !SECTIONS[sectionId]) return;
  homeDialog.open = true;
  hideNativeViews();
  const cfg = homeConfig(sectionId) || {};
  const backdrop = document.createElement('div');
  backdrop.className = 'workbench-dialog-backdrop';
  backdrop.innerHTML = `
    <form class="workbench-dialog home-dialog" id="home-dialog">
      <h3>${esc(sectionLabel(sectionId))} status board</h3>
      <p>A page pinned as the first tab of ${esc(sectionLabel(sectionId))}, refreshed in the background when you open the section.</p>
      <label>Refresh command <span>(re-renders the all-projects page; runs in your home folder)</span>
        <input type="text" id="home-refresh-input" spellcheck="false" placeholder="./scripts/render-board.sh"></label>
      <label>Page <span>(file path, file:// or http(s) URL)</span>
        <input type="text" id="home-page-input" spellcheck="false" placeholder="~/reports/board.html"></label>
      <label>Project refresh command <span>({root} is the active project's folder; it prints the page it wrote)</span>
        <input type="text" id="home-project-input" spellcheck="false" placeholder="cd {root} && ./scripts/render-status.sh"></label>
      <label>Action command <span>(optional; runs for the board's teamaicoder://action links, with the payload JSON on stdin)</span>
        <input type="text" id="home-action-input" spellcheck="false" placeholder="./scripts/board-action.sh"></label>
      <p class="invalid" id="home-invalid" hidden>Set a page, or a project refresh command.</p>
      <div class="workbench-dialog-actions">
        <button type="button" class="workbench-btn" id="home-dialog-cancel">Cancel</button>
        <button type="submit" class="workbench-btn primary" id="home-dialog-save">Save</button>
      </div>
    </form>`;
  document.body.appendChild(backdrop);
  const field = id => backdrop.querySelector(id);
  field('#home-refresh-input').value = cfg.refresh || '';
  field('#home-page-input').value = cfg.page || '';
  field('#home-project-input').value = cfg.projectRefresh || '';
  field('#home-action-input').value = cfg.actionCommand || '';
  field('#home-refresh-input').focus();

  const close = () => {
    backdrop.remove();
    homeDialog.open = false;
    restoreNativeViews();
  };
  field('#home-dialog-cancel').addEventListener('click', close);
  backdrop.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  backdrop.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const entry = {
      refresh: field('#home-refresh-input').value.trim() || null,
      page: field('#home-page-input').value.trim() || null,
      projectRefresh: field('#home-project-input').value.trim() || null,
      actionCommand: field('#home-action-input').value.trim() || null,
    };
    if (!entry.page && !entry.projectRefresh) { field('#home-invalid').hidden = false; return; }
    await setSectionHome(sectionId, entry);
    close();
    showSection(sectionId);
  });
}

// Save (or clear, with null) a section's status board and apply it
async function setSectionHome(sectionId, entry) {
  if (!state.prefs.sectionHome) state.prefs.sectionHome = {};
  if (entry) state.prefs.sectionHome[sectionId] = entry;
  else delete state.prefs.sectionHome[sectionId];
  await savePrefs();
  // Main normalises it (expands ~, turns paths into file:// URLs)
  state.prefs.sectionHome = (await window.api.loadPrefs()).sectionHome;
  const sec = SECTIONS[sectionId];
  const home = sec.s.tabs.find(t => t.type === 'home');
  if (home) { home.lastRun = {}; home.pages = {}; home.url = ''; }
  if (sec.ready) await sec.ensureHome();
}

// A brief success message in the Status tab's toolbar
const HOME_NOTE_MS = 8000;

function showHomeNote(sec, tab, message) {
  const note = homePane(sec, tab)?.querySelector('.home-note');
  if (!note) return;
  clearTimeout(tab.noteTimer);
  note.textContent = message;
  note.title = message;
  note.hidden = false;
  tab.noteTimer = setTimeout(() => { note.hidden = true; }, HOME_NOTE_MS);
}

// Board actions (teamaicoder:// links in a Status tab), run by main:
//   terminal       open a Chat + Preview tab in the section running claude
//   action-start   the action command started
//   action-done    it succeeded: show its message, refresh the board now
//   action-failed  it failed: show its error output
//   error          the link was refused (unknown project, no action command…)
async function onHomeEvent({ section, type, message, cwd, command }) {
  const sec = SECTIONS[section];
  if (!sec) return;
  const tab = sec.s.tabs.find(t => t.type === 'home');
  if (type === 'terminal') {
    showSection(section);
    const split = await sec.openSplitTab(cwd, { input: `${command}\r` });
    const ti = split && terminals.get(split.ptyId);
    if (ti) requestAnimationFrame(() => ti.term.focus());
    return;
  }
  if (!tab) return;
  if (type === 'action-start') {
    tab.actionRunning = true;
    showHomeError(sec, tab, null);
  } else if (type === 'action-done') {
    tab.actionRunning = false;
    showHomeError(sec, tab, null);
    showHomeNote(sec, tab, message || 'Done.');
    showHome(sec, tab, { force: true });
  } else if (type === 'action-failed' || type === 'error') {
    if (type === 'action-failed') tab.actionRunning = false;
    showHomeError(sec, tab, message || 'The action failed.');
  }
  updateHomeToolbar(sec, tab);
}

function initSectionHome() {
  window.api.onShowHidden(setShowHidden);
  window.api.onHomeConfigure(({ section }) => openHomeDialog(section));
  window.api.onHomeClear(({ section }) => setSectionHome(section, null));
  window.api.onHomeEvent(ev => onHomeEvent(ev).catch(err => console.error('[app] board action failed:', err)));
}

// ── Session: reopen the last tabs on launch ──────────────────────────────────
// Build's tabs are restored during init; each section's on its first visit
// (sections initialise lazily). Until a section is restored its saved tabs are
// carried over unchanged, so visiting only Build doesn't lose them.
const sessionState = { saved: null, claudeResume: new Map(), restoring: true, timer: null, lastJson: null };

function activeSectionId() {
  return document.querySelector('.nav-tab.active')?.dataset.section || 'build';
}

function snapshotSession() {
  const saved = sessionState.saved || TacSession.normalizeSession(null);
  const sections = { build: TacSession.serializeTabs(state.tabs, state.activeTabId) };
  for (const [id, sec] of Object.entries(SECTIONS)) {
    sections[id] = sec.sessionRestored
      ? TacSession.serializeTabs(sec.s.tabs, sec.s.activeTabId)
      : saved.sections[id];
  }
  const chat = issues.chat && issues.chat.ptyId != null
    ? { slug: issues.chat.slug, app: issues.chat.app, claudeSession: issues.chat.claudeSession }
    // Not yet reopened after a relaunch: keep what was saved
    : (issues.resumePending ? saved.issuesChat : null);
  return { version: TacSession.VERSION, activeSection: activeSectionId(), sections, issuesChat: chat || null };
}

async function saveSessionNow() {
  if (sessionState.restoring) return;
  const snap = snapshotSession();
  const ptyIds = [];
  for (const sec of Object.values(snap.sections)) {
    for (const e of sec.tabs) if (e.ptyId != null) ptyIds.push(e.ptyId);
  }
  if (ptyIds.length) TacSession.applyPtyInfo(snap, await window.api.ptyInfo(ptyIds));
  const json = JSON.stringify(snap);
  if (json === sessionState.lastJson) return;
  sessionState.lastJson = json;
  state.prefs.session = snap;
  await savePrefs();
}

function scheduleSessionSave() {
  if (sessionState.restoring) return;
  clearTimeout(sessionState.timer);
  sessionState.timer = setTimeout(() => {
    saveSessionNow().catch(err => console.warn('[app] session save failed:', err));
  }, 400);
}

// Recreate saved tabs with the given openers, in order and in the background.
// Missing files and folders are skipped. Returns the tab to make active.
async function restoreEntries(sectionId, saved, openers) {
  const created = [];
  for (const [i, e] of saved.tabs.entries()) {
    let tab = null;
    try {
      const command = state.prefs.restoreClaude !== false ? sessionState.claudeResume.get(`${sectionId}:${i}`) : undefined;
      const input = command ? `${command}\r` : undefined;
      if (e.type === 'file') {
        if ((await window.api.pathExists(e.path)).exists) tab = await openers.file(e.path);
      } else if (e.type === 'terminal' && openers.terminal) {
        if ((await window.api.pathExists(e.cwd)).isDir) tab = await openers.terminal(e.cwd, input);
      } else if (e.type === 'browser') {
        tab = await openers.browser(e.url);
      } else if (e.type === 'split') {
        if ((await window.api.pathExists(e.cwd)).isDir) tab = await openers.split(e.cwd, e.url, input);
      }
      // A resumed conversation keeps its ID until the terminal says otherwise
      if (tab && input && e.claudeSession && input.includes(e.claudeSession)) tab.claudeSession = e.claudeSession;
    } catch (err) {
      console.warn(`[app] restore ${sectionId}:${i} failed:`, err);
    }
    created.push(tab || null);
  }
  return created[saved.active] || created.find(Boolean) || null;
}

async function restoreSession() {
  const saved = TacSession.normalizeSession(state.prefs.session);
  sessionState.saved = saved;
  sessionState.claudeResume = TacSession.claudeResumeCommands(saved);
  // The Issues chat comes back on the first visit to Issues with its project active
  issues.resumePending = state.prefs.restoreClaude !== false ? saved.issuesChat : null;
  const build = saved.sections.build;
  if (build.tabs.length) {
    const active = await restoreEntries('build', build, {
      file: async p => {
        await openFileTab({ path: p, name: TacPaths.basename(p) }, { activate: false });
        return state.tabs.find(t => t.id === p);
      },
      terminal: (cwd, input) => openTerminalTab(cwd, { input, activate: false }),
      browser: url => openBrowserTab(url, { activate: false }),
      split: (cwd, url, input) => openSplitTab(cwd, { url, input, activate: false }),
    });
    if (active) setActiveTab(active.id);
  }
  sessionState.restoring = false;
  if (saved.activeSection !== 'build') showSection(saved.activeSection);
  scheduleSessionSave();
  setInterval(() => saveSessionNow().catch(() => {}), 30000);
}

// Switch the top-level section (no-op if it's already active or its tab is hidden)
function showSection(id) {
  const navTab = document.querySelector(`.nav-tab[data-section="${id}"]`);
  if (!navTab || navTab.hidden || navTab.classList.contains('active')) return;
  navTab.click();
}

// ── Pages opened from terminals ───────────────────────────────────────────────
// teamai-open ($BROWSER in every terminal) → main → here, with the terminal's
// ptyId. A Chat + Preview tab shows the page in its own preview; a terminal tab
// or a section's bottom terminal gets a new browser tab beside it.
function navigateSplitPreview(tab, url, renderBar) {
  setTabUrl(tab, url);
  updateBrowserToolbar(tab.viewId, { url });
  renderBar();
  window.api.browserNavigate(tab.viewId, url).catch(() => {});
}

async function openFromTerminal({ url, ptyId }) {
  const owns = t => ptyId != null && String(t.ptyId) === String(ptyId);
  const buildTab = state.tabs.find(owns);
  if (buildTab) {
    showSection('build');
    if (buildTab.type === 'split') {
      navigateSplitPreview(buildTab, url, renderTabBar);
      setActiveTab(buildTab.id);
    } else {
      await openBrowserTab(url, { afterId: buildTab.id });
    }
    return;
  }
  for (const [id, sec] of Object.entries(SECTIONS)) {
    const tab = sec.s.tabs.find(owns);
    if (tab) {
      showSection(id);
      navigateSplitPreview(tab, url, () => sec.renderTabBar());
      sec.setActiveTab(tab.id);
      return;
    }
    if (ptyId != null && String(sec.terminalPtyId) === String(ptyId)) {
      showSection(id);
      await sec.openBrowserTab(url, { afterId: sec.s.activeTabId });
      return;
    }
  }
  showSection('build');
  await openBrowserTab(url);
}

// ── Init ──────────────────────────────────────────────────────────────────────
// "0.1.2 is out · Download" in the top bar, when main has found a newer release
function initUpdateNote() {
  const note = document.getElementById('update-note');
  const link = document.getElementById('update-note-link');
  const show = offer => {
    note.hidden = !offer;
    link.textContent = offer ? `${offer.version} is out · Download` : '';
  };
  link.addEventListener('click', () => window.api.updateOpen());
  document.getElementById('update-note-close').addEventListener('click', () => {
    window.api.updateDismiss();
    show(null);
  });
  window.api.onUpdateAvailable(show);
  window.api.updateGet().then(show);
}

async function init() {
  console.log('[app] init() start');

  if (!window.api) throw new Error('window.api is undefined — preload did not run correctly');

  console.log('[app] loading prefs');
  state.prefs = await window.api.loadPrefs();
  console.log(`[app] prefs loaded: ${state.prefs.projects.length} projects, ${state.prefs.starredFolders.length} starred folders`);

  const startDir = state.prefs.lastOpenFolder || window.api.homedir();
  state.rootDir = startDir;
  console.log('[app] startDir:', startDir);

  // Register PTY event listeners once
  window.api.onPtyData(({ id, data }) => {
    const ti = terminals.get(id);
    if (ti) ti.term.write(data);
    else console.warn(`[app] pty:data for unknown id=${id}`);
  });

  window.api.onPtyExit(({ id }) => {
    console.log(`[app] pty:exit id=${id}`);
    const ti = terminals.get(id);
    if (ti) ti.term.write('\r\n\x1b[90m[Process exited]\x1b[0m\r\n');
  });

  // Context menu actions (rename, new-file, new-folder, refresh) from native menu
  window.api.onCtxAction(({ type, path: ctxPath, isDir, parentDir, section }) => {
    const sec = SECTIONS[section];
    const navigateFn = sec ? (d => sec.navigateTo(d)) : navigateTo;
    const currentDir  = sec ? sec.s.currentDir : state.currentDir;
    if (type === 'refresh') {
      navigateFn(currentDir);
    } else if (type === 'rename') {
      startInlineRename({ path: ctxPath, isDir, section });
    } else if (type === 'new-file') {
      startInlineCreate({ parentDir, createDir: false, section });
    } else if (type === 'new-folder') {
      startInlineCreate({ parentDir, createDir: true, section });
    }
  });

  // Browser view navigation events from main process
  // (Build tabs or any section's tabs — each owner has its own tab bar and opener)
  window.api.onBrowserEvent(event => {
    const { id: viewId, type, url, title } = event;
    if (viewId && viewId === issues.viewId) { onIssuesBrowserEvent(event); return; }
    const owner = findViewOwner(viewId);
    if (!owner) return;
    const { tab } = owner;
    if (type === 'navigate' && url) {
      setTabUrl(tab, url);
      updateBrowserToolbar(viewId, event);
      owner.renderTabBar();
      scheduleSessionSave();
    } else if (type === 'title' && title && !tab.url && tab.type === 'browser') {
      tab.title = title;
      owner.renderTabBar();
    } else if (type === 'open-tab' && url) {
      owner.openBrowserTab(url);
    }
  });

  // Reposition browser views on window resize (Build section + all FBS sections)
  window.addEventListener('resize', () => {
    positionIssues();
    const active = state.tabs.find(t => t.id === state.activeTabId);
    if (active?.viewId) positionBrowserView(active);
    for (const sec of Object.values(SECTIONS)) {
      const secActive = sec.s.tabs.find(t => t.id === sec.s.activeTabId);
      if (secActive?.viewId) sec._positionBrowserView(secActive);
    }
  });

  // Auto-reload: when a watched file changes, reload any matching tab in view mode
  window.api.onFileChanged(({ filePath }) => {
    for (const sec of Object.values(SECTIONS)) {
      const tabId = `${sec.prefix}${filePath}`;
      const tab = sec.s.tabs.find(t => t.id === tabId);
      if (!tab || tab.editMode) continue;
      window.api.readFile(filePath).then(content => {
        tab.content = content;
        const contentEl = sec.el('tab-content');
        if (contentEl) {
          for (const pane of contentEl.querySelectorAll('.tab-pane')) {
            if (pane.dataset.tabId === tabId) { buildFilePane(pane, tab); break; }
          }
        }
      }).catch(() => {});
    }
  });

  await navigateTo(startDir);
  renderTabBar();
  updatePanelVisibility();
  initWorkbench();
  initProjects();
  initIssues();
  initSectionHome();
  window.api.onPreviewOpen(req => openFromTerminal(req).catch(err => console.error('[app] preview:open failed:', err)));
  await restoreSession();
  window.api.onOpenFile(({ filePath }) => openFileFromFinder(filePath));
  for (const filePath of await window.api.appReady()) openFileFromFinder(filePath);
  initUpdateNote();
  window.TacGithub?.init();
  console.log('[app] init() complete');
}

// Test helpers — only used when NODE_ENV=test (Playwright UI tests)
window._testAddProjectFolder = dir => runAddProjectFolder(dir);
window._testNavigateTo = async (dir) => {
  state.rootDir = dir;
  await navigateTo(dir);
};

window._testSetSectionHome = (sectionId, entry) => setSectionHome(sectionId, entry);

window._testImportProjects = (portfolioDir, workspaceRoot) => runProjectImport({ portfolioDir, workspaceRoot });

// Global safety nets — surface any unhandled promise rejections or JS errors
window.addEventListener('unhandledrejection', e => {
  console.error('[app] unhandledrejection:', e.reason?.stack ?? e.reason);
});
window.addEventListener('error', e => {
  console.error('[app] uncaught error:', e.message, e.filename, e.lineno);
});

// ── Workbench (the dashboard as a web tab) ────────────────────────────────
// The URL is a preference set from the Workbench menu. The tab is hidden until
// it's set. The web view itself lives in main (one persistent-session view).
const workbench = { loadedUrl: null, failed: false, dialogOpen: false };

function isWorkbenchActive() {
  return document.getElementById('section-workbench').classList.contains('active');
}

function positionWorkbench() {
  if (!isWorkbenchActive() || workbench.failed || workbench.dialogOpen || !state.prefs.workbenchUrl) {
    window.api.workbenchHide();
    return;
  }
  const r = document.getElementById('workbench-host').getBoundingClientRect();
  window.api.workbenchShow({ x: r.x, y: r.y, width: r.width, height: r.height });
}

function showWorkbenchError(message) {
  workbench.failed = true;
  document.getElementById('workbench-error-detail').textContent = message;
  document.getElementById('workbench-error').hidden = false;
  positionWorkbench();
}

function loadWorkbench() {
  const url = state.prefs.workbenchUrl;
  if (!url) return;
  workbench.loadedUrl = url;
  workbench.failed = false;
  document.getElementById('workbench-error').hidden = true;
  window.api.workbenchLoad(url);
  positionWorkbench();
}

// Show or hide the tab to match the preference; load the view when the URL changes
function applyWorkbenchUrl() {
  const url = state.prefs.workbenchUrl;
  document.getElementById('nav-workbench').hidden = !url;
  document.getElementById('workbench-url').textContent = url || '';
  if (!url) {
    workbench.loadedUrl = null;
    if (isWorkbenchActive()) document.querySelector('.nav-tab[data-section="build"]').click();
    window.api.workbenchHide();
    return;
  }
  if (url !== workbench.loadedUrl) loadWorkbench();
}

function openWorkbenchDialog() {
  if (workbench.dialogOpen) return;
  workbench.dialogOpen = true;
  positionWorkbench();   // the native view would cover the dialog

  const backdrop = document.createElement('div');
  backdrop.className = 'workbench-dialog-backdrop';
  backdrop.innerHTML = `
    <form class="workbench-dialog" id="workbench-dialog">
      <h3>Workbench URL</h3>
      <p>The dashboard's address, for example your Workbench server on the tailnet. Leave it empty to hide the Workbench tab.</p>
      <input type="text" id="workbench-url-input" placeholder="https://workbench.example.com" spellcheck="false">
      <p class="invalid" id="workbench-url-invalid" hidden>Enter an http:// or https:// address.</p>
      <div class="workbench-dialog-actions">
        <button type="button" class="workbench-btn" id="workbench-dialog-cancel">Cancel</button>
        <button type="submit" class="workbench-btn primary" id="workbench-dialog-save">Save</button>
      </div>
    </form>`;
  document.body.appendChild(backdrop);
  const input = backdrop.querySelector('#workbench-url-input');
  input.value = state.prefs.workbenchUrl || '';
  input.focus();
  input.select();

  const close = () => {
    backdrop.remove();
    workbench.dialogOpen = false;
    positionWorkbench();
  };
  backdrop.querySelector('#workbench-dialog-cancel').addEventListener('click', close);
  backdrop.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  backdrop.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const raw = input.value.trim();
    let url = null;
    if (raw) {
      try {
        const u = new URL(raw);
        if (u.protocol === 'http:' || u.protocol === 'https:') url = u.href;
      } catch {}
      if (!url) { backdrop.querySelector('#workbench-url-invalid').hidden = false; return; }
    }
    state.prefs.workbenchUrl = url;
    await savePrefs();
    close();
    applyWorkbenchUrl();
    if (url) document.getElementById('nav-workbench').click();
  });
}

function initWorkbench() {
  window.api.onWorkbenchConfigure(openWorkbenchDialog);
  window.api.onWorkbenchEvent(({ type, desc, url }) => {
    if (type === 'fail') showWorkbenchError(`${desc || 'The page failed to load'}: ${url}`);
  });
  document.getElementById('workbench-settings').addEventListener('click', openWorkbenchDialog);
  document.getElementById('workbench-reload').addEventListener('click', loadWorkbench);
  document.getElementById('workbench-retry').addEventListener('click', loadWorkbench);
  window.addEventListener('resize', positionWorkbench);
  applyWorkbenchUrl();
}

// ── Projects ──────────────────────────────────────────────────────────────
// Projects are imported from a portfolio (Projects → Import Projects from Markdown Files…)
// and kept in preferences. Choosing one points Build and every section at the
// project's folder, and lists its repos at the top of the Build sidebar.
const projectMenu = { open: false };

function activeProject() {
  return state.prefs.projects.find(p => p.slug === state.prefs.activeProject) || null;
}

const HEALTH_LABEL = { green: 'On track', amber: 'At risk', red: 'Off track' };

function projectChips(p) {
  const health = ['green', 'amber', 'red'].includes(p.health) ? p.health : 'unknown';
  const dot = `<span class="project-health ${health}" title="${esc(HEALTH_LABEL[health] || 'Health not set')}"></span>`;
  const phase = p.phase ? `<span class="project-phase">${esc(p.phase)}</span>` : '';
  return dot + phase;
}

// A project's folder name (or slug when it has no folder), when it differs
// from the title: a folder added as a project takes its title from RELEASE.md
// or PRODUCT.md, which may not match the folder it was added from
function projectAltName(p) {
  const name = p.root ? TacPaths.basename(p.root) : p.slug;
  return name && name.toLowerCase() !== String(p.title || '').toLowerCase() ? name : '';
}

// The title, with a differing folder name as muted secondary text
function projectTitleHtml(p, cls) {
  const alt = projectAltName(p);
  return `<span class="${cls}">${esc(p.title)}${alt ? `<span class="project-alt-name"> · ${esc(alt)}</span>` : ''}</span>`;
}

function renderProjectSwitcher() {
  const el = document.getElementById('project-switcher');
  if (!el) return;
  const p = activeProject();
  el.innerHTML = p
    ? `${projectChips(p)}${projectTitleHtml(p, 'project-switcher-title')}${IC.chevron}`
    : `<span class="project-switcher-title">${state.prefs.projects.length ? 'Choose project' : 'Projects'}</span>${IC.chevron}`;
  el.title = p ? (p.oneLiner || p.title) : 'Choose or import a project';
}

// Native web views sit above the page, so hide them while the menu is open
function hideNativeViews() {
  for (const t of state.tabs) if (t.viewId) window.api.browserHide(t.viewId);
  for (const sec of Object.values(SECTIONS)) for (const t of sec.s.tabs) if (t.viewId) window.api.browserHide(t.viewId);
  if (issues.viewId) window.api.browserHide(issues.viewId);
  window.api.workbenchHide();
}

function restoreNativeViews() {
  const section = document.querySelector('.nav-tab.active')?.dataset.section;
  if (section === 'build') {
    const active = state.tabs.find(t => t.id === state.activeTabId);
    if (active?.viewId) positionBrowserView(active);
  } else if (SECTIONS[section]) {
    const sec = SECTIONS[section];
    const active = sec.s.tabs.find(t => t.id === sec.s.activeTabId);
    if (active?.viewId) sec._positionBrowserView(active);
  }
  positionWorkbench();
  positionIssues();
}

function closeProjectMenu() {
  document.getElementById('project-menu')?.remove();
  if (!projectMenu.open) return;
  projectMenu.open = false;
  restoreNativeViews();
}

function openProjectMenu() {
  if (projectMenu.open) { closeProjectMenu(); return; }
  projectMenu.open = true;
  hideNativeViews();

  const menu = document.createElement('div');
  menu.id = 'project-menu';
  menu.className = 'project-menu';
  for (const p of state.prefs.projects) {
    const item = document.createElement('button');
    item.className = `project-menu-item${p.slug === state.prefs.activeProject ? ' active' : ''}`;
    item.dataset.slug = p.slug;
    item.disabled = !p.root;
    item.title = p.root ? p.root : 'No local folder found for this project';
    item.innerHTML = `${projectChips(p)}${projectTitleHtml(p, 'project-menu-title')}`;
    item.onclick = () => { closeProjectMenu(); selectProject(p.slug); };
    menu.appendChild(item);
  }
  if (state.prefs.projects.length) {
    const sep = document.createElement('div');
    sep.className = 'project-menu-sep';
    menu.appendChild(sep);
  }
  // Adding one folder comes first: it's what a new user needs. Importing a
  // folder of project files (one <slug>.md per project) is for many projects.
  const actions = [['Add project folder…', () => runAddProjectFolder()]];
  actions.push(['Import projects from Markdown files…', () => runProjectImport({ pick: true })]);
  if (state.prefs.portfolioDir) actions.push(['Re-import projects', () => runProjectImport({})]);
  if (activeProject() && state.currentDir) actions.push(['Use current folder as project folder', pinProjectRoot]);
  if (activeProject()?.root && state.projectApps) {
    actions.push(state.projectApps.source === 'file' || state.projectApps.errors.length
      ? ['Edit apps (teamaicoder.json)', openAppsFile]
      : ['Define apps (create teamaicoder.json)…', createAppsFile]);
  }
  for (const [label, fn] of actions) {
    const item = document.createElement('button');
    item.className = 'project-menu-item action';
    item.textContent = label;
    item.onclick = () => { closeProjectMenu(); fn(); };
    menu.appendChild(item);
  }

  const r = document.getElementById('project-switcher').getBoundingClientRect();
  menu.style.left = `${r.left}px`;
  menu.style.top = `${r.bottom + 2}px`;
  document.body.appendChild(menu);
}

async function selectProject(slug) {
  const p = state.prefs.projects.find(x => x.slug === slug);
  if (!p || !p.root) return;
  state.prefs.activeProject = slug;
  state.rootDir = p.root;
  state.projectApps = null;
  await navigateTo(p.root);   // saves prefs
  const starts = await window.api.projectsSectionFolders({ slug }) || {};
  for (const [id, sec] of Object.entries(SECTIONS)) sec.setRoot(p.root, starts[id] || p.root);
  renderProjectSwitcher();
  await refreshProjectApps();
  for (const sec of Object.values(SECTIONS)) {
    const home = sec.s.tabs.find(t => t.type === 'home');
    if (home) showHome(sec, home);
  }
}

async function pinProjectRoot() {
  const p = activeProject();
  if (!p || !state.currentDir) return;
  p.root = state.currentDir;
  p.rootPinned = true;
  await selectProject(p.slug);
}

async function runProjectImport({ pick = false, portfolioDir, workspaceRoot } = {}) {
  const result = await window.api.projectsImport({
    portfolioDir: portfolioDir ?? state.prefs.portfolioDir,
    workspaceRoot: workspaceRoot ?? state.prefs.workspaceRoot,
    existing: state.prefs.projects,
    pick,
  });
  if (!result || result.error) return;   // cancelled, or refused (main shows why)
  state.prefs.portfolioDir = result.portfolioDir;
  state.prefs.workspaceRoot = result.workspaceRoot;
  state.prefs.projects = result.projects;
  if (!activeProject()) state.prefs.activeProject = null;
  await savePrefs();
  renderProjectSwitcher();
  await refreshProjectApps();
}

// Add one folder as a project (Projects → Add Project Folder…). `dir` skips
// the folder picker (tests).
async function runAddProjectFolder(dir) {
  const result = await window.api.projectsAddFolder({ existing: state.prefs.projects, dir });
  if (!result) return;
  const updated = state.prefs.projects.some(p => p.slug === result.project.slug);
  state.prefs.projects = result.projects;
  await savePrefs();
  await selectProject(result.project.slug);
  renderProjectSwitcher();
  const p = result.project;
  const alt = projectAltName(p);
  showProjectNote(`${updated ? 'Updated' : 'Added'} ${p.title}${alt ? ` (${alt})` : ''}`);
}

// A brief confirmation beside the project switcher
const PROJECT_NOTE_MS = 6000;
let projectNoteTimer = null;

function showProjectNote(message) {
  let note = document.getElementById('project-note');
  if (!note) {
    note = document.createElement('span');
    note.id = 'project-note';
    note.className = 'project-note';
    note.setAttribute('role', 'status');
    document.getElementById('project-switcher').after(note);
  }
  note.textContent = message;
  note.hidden = false;
  clearTimeout(projectNoteTimer);
  projectNoteTimer = setTimeout(() => { note.hidden = true; }, PROJECT_NOTE_MS);
}

// ── Apps ──────────────────────────────────────────────────────────────────
// An app is a named list of repo/folder paths (a whole repo or a monorepo
// sub-folder), declared in teamaicoder.json in the project folder. Without the
// file each repo is one app. Main reads and watches the file; state.projectApps
// is { source: 'file' | 'default', file, apps: [{ name, paths: [{ spec, path, exists }], repo? }], errors }.

async function refreshProjectApps() {
  const p = activeProject();
  const apps = p && p.root ? await window.api.projectsApps({ slug: p.slug }) : null;
  if (activeProject() !== p) return;   // switched project while this was loading
  state.projectApps = apps;
  renderStarredSection();
  renderIssues();
}

async function openAppsFile() {
  const file = state.projectApps?.file;
  if (!file) return;
  document.querySelector('.nav-tab[data-section="build"]').click();
  await openFileTab({ path: file, name: TacPaths.basename(file) });
}

// Write a starting teamaicoder.json (one app per repo) and open it to edit
async function createAppsFile() {
  const p = activeProject();
  if (!p) return;
  const result = await window.api.projectsCreateAppsFile({ slug: p.slug });
  if (!result || result.error) { showProjectNote(result?.error || 'Could not create teamaicoder.json'); return; }
  state.projectApps = result;
  renderStarredSection();
  showProjectNote('Created teamaicoder.json: one app per repo, ready to edit');
  await openAppsFile();
}

function projectRow({ name, path, title, isRoot, missing, nested, app }) {
  const row = document.createElement('div');
  row.className = `starred-row project-repo${missing ? ' missing' : ''}${nested ? ' nested' : ''}${!missing && state.currentDir === path ? ' active' : ''}`;
  if (app) row.dataset.app = app;
  row.title = title;
  row.innerHTML = `<span class="project-repo-icon">${isRoot ? IC.folderOpen : IC.folder}</span>
    <span class="starred-row-name">${esc(name)}</span>`;
  if (!missing) row.onclick = () => { state.rootDir = activeProject().root; navigateTo(path); };
  return row;
}

// The active project's folder and apps, at the top of the Build sidebar. An
// app with one path is one row; an app with several is a heading over them.
function renderProjectRepos(container) {
  const p = activeProject();
  if (!p) return;
  const label = document.createElement('div');
  label.className = 'starred-label';
  label.textContent = `Project · ${p.title}`;
  container.appendChild(label);
  container.appendChild(projectRow({ name: TacPaths.basename(p.root), path: p.root, title: p.root, isRoot: true }));

  const info = state.projectApps;
  for (const msg of info?.errors || []) {
    const err = document.createElement('div');
    err.className = 'project-apps-error';
    err.textContent = msg;
    err.title = `${msg} Showing one app per repo until it's fixed. Projects menu → Edit apps.`;
    container.appendChild(err);
  }
  const apps = info ? info.apps : p.repos.map(r => ({ name: r.repo.split('/')[1], repo: r.repo, paths: r.path ? [{ spec: r.path, path: r.path, exists: true }] : [] }));
  for (const a of apps) {
    if (!a.paths.length) {
      container.appendChild(projectRow({ name: a.name, app: a.name, missing: true, title: `Not checked out in your workspace folder: ${a.repo || a.name}` }));
      continue;
    }
    if (a.paths.length === 1) {
      const only = a.paths[0];
      if (info?.source !== 'file' && only.path === p.root) continue;   // a one-repo project: the folder row already opens it
      container.appendChild(projectRow({ name: a.name, app: a.name, path: only.path, missing: !only.exists,
        title: only.exists ? only.path : `Folder not found: ${only.spec}` }));
      continue;
    }
    const head = document.createElement('div');
    head.className = 'project-app-heading';
    head.dataset.app = a.name;
    head.textContent = a.name;
    container.appendChild(head);
    for (const ap of a.paths) {
      container.appendChild(projectRow({ name: ap.spec === '.' ? TacPaths.basename(ap.path) : ap.spec, app: a.name, path: ap.path,
        nested: true, missing: !ap.exists, title: ap.exists ? ap.path : `Folder not found: ${ap.spec}` }));
    }
  }
  const div = document.createElement('div');
  div.className = 'starred-divider';
  container.appendChild(div);
}

// ── Issue Tracking ────────────────────────────────────────────────────────
// The Issues section shows the GitHub Project board of one of the active
// project's apps. Each app's board address is kept in
// prefs.issueBoards[<slug>][<app>], and the app last shown in
// prefs.issuesApp[<slug>]. The board is a preview view, so it uses the GitHub
// sign-in shared by every browser tab; nothing here holds a GitHub token.
const issues = { viewId: null, creating: null, loadedUrl: null, dialogOpen: false, chat: null };

function isIssuesActive() {
  return document.getElementById('section-issues').classList.contains('active');
}

// The active project's apps, in the order the Build sidebar lists them
function issueAppNames() {
  const p = activeProject();
  if (!p) return [];
  const apps = state.projectApps ? state.projectApps.apps : p.repos.map(r => ({ name: r.repo.split('/')[1] }));
  return apps.map(a => a.name);
}

function currentIssuesApp() {
  const p = activeProject();
  const names = issueAppNames();
  if (!p || !names.length) return null;
  const saved = state.prefs.issuesApp?.[p.slug];
  return names.includes(saved) ? saved : names[0];
}

function boardUrlFor(app) {
  const p = activeProject();
  return (p && app && state.prefs.issueBoards?.[p.slug]?.[app]) || null;
}

function positionIssues() {
  if (!issues.viewId) return;
  const url = boardUrlFor(currentIssuesApp());
  if (!isIssuesActive() || !url || issues.dialogOpen || projectMenu.open) {
    window.api.browserHide(issues.viewId);
    return;
  }
  const r = document.getElementById('issues-host').getBoundingClientRect();
  window.api.browserShow(issues.viewId, { x: r.x, y: r.y, width: r.width, height: r.height });
}

function showIssuesEmpty(title, detail, action) {
  const box = document.getElementById('issues-empty');
  document.getElementById('issues-empty-title').textContent = title;
  document.getElementById('issues-empty-detail').textContent = detail;
  const btn = document.getElementById('issues-empty-action');
  btn.hidden = !action;
  if (action) { btn.textContent = action.label; btn.onclick = action.onClick; }
  box.hidden = false;
}

async function ensureIssuesView() {
  if (issues.viewId) return issues.viewId;
  if (!issues.creating) issues.creating = window.api.browserCreate().then(id => { issues.viewId = id; return id; });
  return issues.creating;
}

// Bring the section in line with the active project, its apps and the saved
// boards: the app picker, the toolbar, the empty state or the board itself
async function renderIssues() {
  const p = activeProject();
  const names = issueAppNames();
  const app = currentIssuesApp();
  const url = boardUrlFor(app);

  const select = document.getElementById('issues-app');
  select.hidden = !names.length;
  select.innerHTML = '';
  for (const name of names) {
    const opt = document.createElement('option');
    opt.value = name;
    opt.textContent = boardUrlFor(name) ? name : `${name} (no board)`;
    select.appendChild(opt);
  }
  if (app) select.value = app;
  document.getElementById('issues-url').textContent = url || '';
  document.getElementById('issues-reload').disabled = !url;
  document.getElementById('issues-external').disabled = !url;
  document.getElementById('issues-set').hidden = !app;
  document.getElementById('issues-set').textContent = url ? 'Change board…' : 'Set board…';
  // A chat belongs to one project: choosing another project ends it
  if (issues.chat && issues.chat.slug !== p?.slug) { closeIssuesChat(); return; }
  const pending = issues.resumePending;
  if (pending && !issues.chat && isIssuesActive() && p && p.slug === pending.slug && app === pending.app) {
    issues.resumePending = null;
    openIssuesChat(app, { resume: pending.claudeSession });
  }
  const chatBtn = document.getElementById('issues-chat-btn');
  chatBtn.hidden = !app;
  chatBtn.classList.toggle('on', !!issues.chat);
  if (!url) {
    document.getElementById('issues-back').disabled = true;
    document.getElementById('issues-forward').disabled = true;
  }

  if (!p && !(state.prefs.projects || []).length) {
    showIssuesEmpty('Add a project first',
      'Issue Tracking shows the GitHub Project board for each app in a project. Add your repo\'s folder as a project to start.',
      { label: 'Add project folder…', onClick: () => runAddProjectFolder() });
  } else if (!p) {
    showIssuesEmpty('Choose a project',
      'Issue Tracking shows the GitHub Project board for each app in the active project. Choose a project from the switcher in the top bar.');
  } else if (!app) {
    showIssuesEmpty('No apps in this project',
      'This project has no repos or folders on this computer yet, so there is no app to track issues for.');
  } else if (!url) {
    showIssuesEmpty(`No board for ${app}`,
      'Add the address of the GitHub Project where this app\'s issues are tracked. It opens with the same GitHub sign-in as your browser tabs, so sign in once in any browser tab.',
      { label: 'Set board…', onClick: () => openBoardDialog(app) });
  } else {
    document.getElementById('issues-empty').hidden = true;
    if (!isIssuesActive() && !issues.viewId) return;   // made on the first visit, not at launch
    const id = await ensureIssuesView();
    if (boardUrlFor(currentIssuesApp()) !== url) return;   // changed while the view was being made
    if (url !== issues.loadedUrl) {
      issues.loadedUrl = url;
      window.api.browserNavigate(id, url).catch(err => console.warn('[app] issues board failed to load:', err?.message || err));
    }
  }
  positionIssues();
}

function onIssuesBrowserEvent({ type, url, canGoBack, canGoForward }) {
  if (type === 'navigate' && url) {
    document.getElementById('issues-url').textContent = url;
    document.getElementById('issues-back').disabled = !canGoBack;
    document.getElementById('issues-forward').disabled = !canGoForward;
  } else if (type === 'open-tab' && url) {
    // A link asking for a new tab (an issue opened from the board): a browser tab in Build
    document.querySelector('.nav-tab[data-section="build"]').click();
    openBrowserTab(url);
  }
}

async function saveIssueBoard(app, url) {
  const p = activeProject();
  if (!p || !app) return;
  const boards = { ...(state.prefs.issueBoards || {}) };
  const forProject = { ...(boards[p.slug] || {}) };
  if (url) forProject[app] = url; else delete forProject[app];
  if (Object.keys(forProject).length) boards[p.slug] = forProject; else delete boards[p.slug];
  state.prefs.issueBoards = boards;
  await savePrefs();
}

function openBoardDialog(app = currentIssuesApp()) {
  const p = activeProject();
  if (!p || !app || issues.dialogOpen) return;
  issues.dialogOpen = true;
  positionIssues();   // the native view would cover the dialog

  const backdrop = document.createElement('div');
  backdrop.className = 'workbench-dialog-backdrop';
  backdrop.innerHTML = `
    <form class="workbench-dialog board-dialog" id="board-dialog">
      <h3></h3>
      <p>The GitHub Project where this app's issues are tracked, for example
        <code>https://github.com/orgs/your-org/projects/1</code> or <code>https://github.com/users/you/projects/1</code>.
        Leave it empty to remove the board.</p>
      <input type="text" id="board-url-input" placeholder="https://github.com/orgs/your-org/projects/1" spellcheck="false">
      <p class="hint" id="board-url-hint" hidden>That isn't a GitHub Project address. It will still open here.</p>
      <p class="invalid" id="board-url-invalid" hidden>Enter an http:// or https:// address.</p>
      <div class="workbench-dialog-actions">
        <button type="button" class="workbench-btn" id="board-dialog-cancel">Cancel</button>
        <button type="submit" class="workbench-btn primary" id="board-dialog-save">Save</button>
      </div>
    </form>`;
  backdrop.querySelector('h3').textContent = `Board for ${app}`;
  document.body.appendChild(backdrop);
  const input = backdrop.querySelector('#board-url-input');
  const hint = backdrop.querySelector('#board-url-hint');
  const invalid = backdrop.querySelector('#board-url-invalid');
  const check = () => {
    const url = window.TacBoards.normalizeBoardUrl(input.value);
    hint.hidden = !url || window.TacBoards.isGitHubProjectUrl(url);
    if (url || !input.value.trim()) invalid.hidden = true;
  };
  input.value = boardUrlFor(app) || '';
  input.addEventListener('input', check);
  check();
  input.focus();
  input.select();

  const close = () => {
    backdrop.remove();
    issues.dialogOpen = false;
    positionIssues();
  };
  backdrop.querySelector('#board-dialog-cancel').addEventListener('click', close);
  backdrop.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
  backdrop.querySelector('form').addEventListener('submit', async e => {
    e.preventDefault();
    const raw = input.value.trim();
    const url = raw ? window.TacBoards.normalizeBoardUrl(raw) : null;
    if (raw && !url) { invalid.hidden = false; return; }
    await saveIssueBoard(app, url);
    close();
    renderIssues();
  });
}

// ── Chat agent in Issues ──────────────────────────────────────────────────
// Chat opens the user's own Claude Code beside the board, in the app's folder,
// started by main with a brief and fixed rules (main/chat-agent.js). One chat
// at a time; the board takes the rest of the width.
async function openIssuesChat(app = currentIssuesApp(), { resume = null } = {}) {
  const p = activeProject();
  if (!p || !app || issues.chat) return;
  // Its own conversation ID, saved with the session so a relaunch resumes it
  const claudeSession = resume || crypto.randomUUID();
  issues.chat = { slug: p.slug, app, ptyId: null, claudeSession };
  const pane = document.getElementById('issues-chat');
  const note = document.getElementById('issues-chat-note');
  const termEl = document.getElementById('issues-chat-term');
  document.getElementById('issues-chat-title').textContent = `Chat · ${app}`;
  pane.hidden = false;
  note.hidden = true;
  termEl.replaceChildren();
  const res = await window.api.issuesChatCommand(p.slug, app, claudeSession, !!resume);
  if (!res.ok) {
    note.textContent = res.error;
    note.hidden = false;
    issues.chat = { slug: p.slug, app, ptyId: null, claudeSession };
    renderIssues();
    return;
  }
  const spawned = await spawnPty(res.cwd);
  if (!spawned) { note.textContent = "Couldn't start a terminal."; note.hidden = false; return; }
  issues.chat = { slug: p.slug, app, ptyId: spawned.ptyId, claudeSession };
  scheduleSessionSave();
  attachTerminal(termEl, spawned.ptyId);
  window.api.ptyWrite(spawned.ptyId, `${res.command}\r`);
  requestAnimationFrame(() => terminals.get(spawned.ptyId)?.term.focus());
  renderIssues();
}

function closeIssuesChat() {
  const chat = issues.chat;
  issues.chat = null;
  if (chat && chat.ptyId != null) {
    window.api.ptyKill(chat.ptyId);
    const ti = terminals.get(chat.ptyId);
    if (ti) { try { ti.term.dispose(); } catch { } }
    terminals.delete(chat.ptyId);
  }
  document.getElementById('issues-chat').hidden = true;
  document.getElementById('issues-chat-term').replaceChildren();
  scheduleSessionSave();
  renderIssues();
}

function initIssues() {
  document.getElementById('issues-chat-btn').addEventListener('click', () => (issues.chat ? closeIssuesChat() : openIssuesChat()));
  document.getElementById('issues-chat-close').addEventListener('click', closeIssuesChat);
  // The board's native view follows the host as the chat opens and closes
  new ResizeObserver(() => positionIssues()).observe(document.getElementById('issues-host'));
  document.getElementById('issues-app').addEventListener('change', async e => {
    const p = activeProject();
    if (!p) return;
    // A chat is about one app: switching app asks before restarting it there
    const chosen = e.target.value;
    if (issues.chat && issues.chat.app !== chosen) {
      if (!window.confirm(`Restart the chat for ${chosen}? The chat for ${issues.chat.app} will end.`)) {
        e.target.value = currentIssuesApp();
        return;
      }
      state.prefs.issuesApp = { ...(state.prefs.issuesApp || {}), [p.slug]: chosen };
      await savePrefs();
      closeIssuesChat();
      openIssuesChat(chosen);
      return;
    }
    state.prefs.issuesApp = { ...(state.prefs.issuesApp || {}), [p.slug]: e.target.value };
    await savePrefs();
    renderIssues();
  });
  document.getElementById('issues-set').addEventListener('click', () => openBoardDialog());
  document.getElementById('issues-reload').addEventListener('click', () => { if (issues.viewId) window.api.browserReload(issues.viewId); });
  document.getElementById('issues-back').addEventListener('click', () => { if (issues.viewId) window.api.browserBack(issues.viewId); });
  document.getElementById('issues-forward').addEventListener('click', () => { if (issues.viewId) window.api.browserForward(issues.viewId); });
  document.getElementById('issues-external').addEventListener('click', () => { if (issues.viewId) window.api.browserOpenExternal(issues.viewId); });
  renderIssues();
}

function initProjects() {
  const btn = document.getElementById('project-switcher');
  btn.addEventListener('click', openProjectMenu);
  document.addEventListener('mousedown', e => {
    if (projectMenu.open && !e.target.closest('#project-menu') && !e.target.closest('#project-switcher')) closeProjectMenu();
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && projectMenu.open) closeProjectMenu(); });
  window.api.onProjectsCommand(({ type }) => (type === 'add-folder' ? runAddProjectFolder() : runProjectImport({ pick: type === 'import' })));
  window.api.onProjectsAppsChanged(() => refreshProjectApps());
  renderProjectSwitcher();
  refreshProjectApps();
}

// ── Section intro: what a section is for, shown when nothing is open in it ──
// Plain text from TacSections; a section's own view that isn't built yet is
// named as such rather than drawn.
function renderSectionIntro(el, sectionId, opts) {
  const intro = el && window.TacSections.sectionIntro(sectionId, opts);
  if (!intro) return;
  el.innerHTML = '';
  const add = (tag, cls, text) => {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    el.appendChild(node);
    return node;
  };
  add('h2', 'section-intro-heading', intro.heading);
  add('p', 'section-intro-purpose', intro.purpose);
  add('p', 'section-intro-now', intro.now);
  if (intro.early) {
    const p = add('p', 'section-intro-early', '');
    const badge = document.createElement('span');
    badge.className = 'early-badge';
    badge.textContent = 'Early';
    p.append(badge, ` ${intro.early}`);
  }
  if (intro.notBuilt) add('p', 'section-intro-not-built', intro.notBuilt);
  if (intro.start) {
    add('p', 'section-intro-start', intro.start);
    if (intro.startLink) {
      // Opens in the system browser: main turns navigation away from the app
      // into shell.openExternal for http(s) links.
      const a = document.createElement('a');
      a.className = 'section-intro-link';
      a.href = intro.startLink.url;
      a.textContent = intro.startLink.text;
      el.lastChild.append(' ', a, '.');
    }
  }
}

// ── Early sections in the top bar ─────────────────────────────────────────
// Phases whose own view isn't built yet: dimmed in place, or gathered under
// one "Coming soon" entry (TacSections.EARLY_SECTIONS picks which)
function layoutEarlySections() {
  const { dimmed, soon } = window.TacSections.earlyLayout();
  const navTab = id => document.querySelector(`.nav-tab[data-section="${id}"]`);
  for (const id of dimmed) navTab(id)?.classList.add('early');
  if (!soon.length) return;
  for (const id of soon) navTab(id).hidden = true;
  const btn = document.createElement('button');
  btn.className = 'nav-tab nav-soon';
  btn.id = 'nav-soon';
  btn.type = 'button';
  btn.textContent = 'Coming soon ▾';
  navTab('build').after(btn);
  const menu = document.createElement('div');
  menu.className = 'nav-soon-menu';
  menu.id = 'nav-soon-menu';
  menu.hidden = true;
  for (const id of soon) {
    const item = document.createElement('button');
    item.type = 'button';
    item.className = 'nav-soon-item';
    item.dataset.section = id;
    const name = document.createElement('strong');
    name.textContent = window.TacSections.SECTION_INFO[id].label;
    const what = document.createElement('span');
    what.textContent = window.TacSections.SECTION_INFO[id].purpose;
    item.append(name, what);
    item.addEventListener('click', () => { close(); navTab(id).click(); });
    menu.appendChild(item);
  }
  document.body.appendChild(menu);
  const close = () => { if (menu.hidden) return; menu.hidden = true; restoreNativeViews(); };
  btn.addEventListener('click', () => {
    if (!menu.hidden) { close(); return; }
    const r = btn.getBoundingClientRect();
    menu.style.top = `${Math.round(r.bottom + 4)}px`;
    menu.style.left = `${Math.round(r.left)}px`;
    hideNativeViews();
    menu.hidden = false;
  });
  document.addEventListener('mousedown', e => { if (!e.target.closest('#nav-soon-menu') && !e.target.closest('#nav-soon')) close(); });
}

// ── Top-level navigation ──────────────────────────────────────────────────
function initTopNav() {
  const tabs = document.querySelectorAll('.nav-tab');
  tabs.forEach(tab => { tab.title = window.TacSections.sectionTitle(tab.dataset.section); });
  layoutEarlySections();
  renderSectionIntro(document.getElementById('empty-state'), 'build');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const section = tab.dataset.section;
      tabs.forEach(t => t.classList.toggle('active', t === tab));
      scheduleSessionSave();
      document.querySelectorAll('.section-pane').forEach(pane => {
        pane.classList.toggle('active', pane.id === `section-${section}`);
      });

      if (section === 'build') {
        // Re-fit terminal, reposition browser view
        const active = state.tabs.find(t => t.id === state.activeTabId);
        if (active?.ptyId != null) {
          const ti = terminals.get(active.ptyId);
          if (ti) requestAnimationFrame(() => ti.fitAddon.fit());
        }
        if (active?.viewId) requestAnimationFrame(() => positionBrowserView(active));
        // Hide browser views belonging to FBS sections
        for (const s of Object.values(SECTIONS)) {
          for (const t of s.s.tabs) { if (t.viewId) window.api.browserHide(t.viewId); }
        }
      } else {
        // Hide build browser views when leaving Build
        for (const t of state.tabs) { if (t.viewId) window.api.browserHide(t.viewId); }
      }

      if (section === 'workbench' || section === 'issues') {
        for (const s of Object.values(SECTIONS)) {
          for (const t of s.s.tabs) { if (t.viewId) window.api.browserHide(t.viewId); }
        }
      }
      positionWorkbench();
      if (section === 'issues') renderIssues();
      else positionIssues();

      // All other sections: init on first visit, re-fit terminal / show browser on subsequent visits
      const sec = SECTIONS[section];
      if (sec) {
        sec.init();
        sec.onVisible();
      }
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  console.log('[app] DOMContentLoaded — calling init()');
  initTopNav();
  init().catch(err => {
    const box = document.createElement('div');
    box.style.cssText = 'padding:24px;font-family:monospace;color:#c00;white-space:pre-wrap';
    const title = document.createElement('strong');
    title.textContent = 'Startup error';
    box.append(title, `\n\n${err?.stack ?? err}`);
    document.body.replaceChildren(box);
    console.error('[app] init() failed:', err);
  });
});
