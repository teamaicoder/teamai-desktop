'use strict';

console.log('[preload] starting');

// The main window is sandboxed: this preload has no Node modules, only
// Electron's contextBridge and ipcRenderer. Path helpers are in
// renderer/paths.js (window.TacPaths); Markdown is rendered in main.
const { contextBridge, ipcRenderer } = require('electron');

// Fixed for the life of the app, so asked for once
const HOME = ipcRenderer.sendSync('app:homedir');

try {
  contextBridge.exposeInMainWorld('api', {
    homedir: () => HOME,

    // Let an HTML file the user opened load in a preview frame (see main.js)
    allowHtmlPreview: filePath => ipcRenderer.invoke('preview:allow-frame', filePath),

    // File system
    listDir:      p              => ipcRenderer.invoke('fs:list',   p),
    readFile:     p              => ipcRenderer.invoke('fs:read',   p),
    writeFile:    (p, content)   => ipcRenderer.invoke('fs:write',  { filePath: p, content }),
    renameEntry:  (oldPath, newPath) => ipcRenderer.invoke('fs:rename', { oldPath, newPath }),
    deleteEntry:  (entryPath, isDir) => ipcRenderer.invoke('fs:delete', { entryPath, isDir }),
    mkdir:        dirPath        => ipcRenderer.invoke('fs:mkdir',  { dirPath }),
    touch:        filePath       => ipcRenderer.invoke('fs:touch',  { filePath }),
    pathExists:   p              => ipcRenderer.invoke('fs:exists', p),

    // Context menu
    showContextMenu: (p, isDir, section) => ipcRenderer.send('ctx:show', { path: p, isDir, section }),
    onCtxAction:     cb => ipcRenderer.on('ctx:action', (_, p) => cb(p)),

    // Preferences
    loadPrefs: ()     => ipcRenderer.invoke('prefs:load'),
    savePrefs: data   => ipcRenderer.invoke('prefs:save', data),

    // New-version notice (off unless turned on in Help)
    updateGet:         () => ipcRenderer.invoke('update:get'),
    updateOpen:        () => ipcRenderer.invoke('update:open'),
    updateDismiss:     () => ipcRenderer.invoke('update:dismiss'),
    onUpdateAvailable: cb => ipcRenderer.on('update:available', (_, p) => cb(p)),
    // GitHub sign-in: the token stays in main, only the account comes back
    githubStatus:           () => ipcRenderer.invoke('github:status'),
    githubSignIn:           () => ipcRenderer.invoke('github:sign-in'),
    githubOpenVerification: () => ipcRenderer.invoke('github:open-verification'),
    githubCancel:           () => ipcRenderer.invoke('github:cancel'),
    githubSignOut:          () => ipcRenderer.invoke('github:sign-out'),
    githubOpenRevoke:       () => ipcRenderer.invoke('github:open-revoke'),
    onGithubEvent:          cb => ipcRenderer.on('github:event', (_, p) => cb(p)),

    // Git
    gitBranch: p => ipcRenderer.invoke('git:branch', p),

    // Native folder / file pickers
    openFolder: defaultPath => ipcRenderer.invoke('dialog:openFolder', { defaultPath }),
    openFile:   defaultPath => ipcRenderer.invoke('dialog:openFile',   { defaultPath }),

    // Browser (WebContentsView — bypasses X-Frame-Options, full Chromium)
    browserCreate:   (opts)       => ipcRenderer.invoke('browser:create', opts),
    browserNavigate: (id, url)    => ipcRenderer.invoke('browser:navigate', { id, url }),
    browserShow:     (id, bounds) => ipcRenderer.send('browser:show', { id, bounds }),
    browserHide:     (id)         => ipcRenderer.send('browser:hide', { id }),
    browserDestroy:  (id)         => ipcRenderer.invoke('browser:destroy', { id }),
    browserBack:     (id)         => ipcRenderer.invoke('browser:back', { id }),
    browserForward:  (id)         => ipcRenderer.invoke('browser:forward', { id }),
    browserReload:   (id)         => ipcRenderer.invoke('browser:reload', { id }),
    browserOpenExternal: (id)     => ipcRenderer.invoke('browser:open-external', { id }),
    onBrowserEvent:  cb           => ipcRenderer.on('browser:event', (_, p) => cb(p)),

    // Workbench (dashboard web tab)
    workbenchLoad:        url    => ipcRenderer.invoke('workbench:load', url),
    workbenchReload:      ()     => ipcRenderer.invoke('workbench:reload'),
    workbenchShow:        bounds => ipcRenderer.send('workbench:show', { bounds }),
    workbenchHide:        ()     => ipcRenderer.send('workbench:hide'),
    onWorkbenchEvent:     cb     => ipcRenderer.on('workbench:event', (_, p) => cb(p)),
    onWorkbenchConfigure: cb     => ipcRenderer.on('workbench:configure', () => cb()),
    projectsImport:       opts   => ipcRenderer.invoke('projects:import', opts),
    projectsAddFolder:    opts   => ipcRenderer.invoke('projects:add-folder', opts),
    projectsApps:         opts   => ipcRenderer.invoke('projects:apps', opts),
    projectsSectionFolders: opts => ipcRenderer.invoke('projects:section-folders', opts),
    projectsCreateAppsFile: opts => ipcRenderer.invoke('projects:create-apps-file', opts),
    onProjectsAppsChanged: cb    => ipcRenderer.on('projects:apps-changed', () => cb()),
    onProjectsCommand:    cb     => ipcRenderer.on('projects:command', (_, p) => cb(p)),

    // Files opened from Finder; appReady() returns any that arrived before init finished
    appReady:   ()  => ipcRenderer.invoke('app:ready'),
    onOpenFile: cb  => ipcRenderer.on('app:open-file', (_, p) => cb(p)),

    // Section home (status board): refresh runs the configured command in main
    homeRefresh:     opts => ipcRenderer.invoke('home:refresh', opts),
    onHomeConfigure: cb   => ipcRenderer.on('home:configure', (_, p) => cb(p)),
    onHomeClear:     cb   => ipcRenderer.on('home:clear', (_, p) => cb(p)),
    // Board actions from teamaicoder:// links: { section, type, ... }
    onHomeEvent:     cb   => ipcRenderer.on('home:event', (_, p) => cb(p)),

    // Pages opened from a terminal (teamai-open / $BROWSER): { url, ptyId }
    onPreviewOpen: cb => ipcRenderer.on('preview:open', (_, p) => cb(p)),

    // Markdown → HTML, rendered in main; filter it with TacSafeHtml before showing it
    renderMarkdown: text => ipcRenderer.invoke('md:render', String(text ?? '')),

    // PTY
    ptySpawn:  cwd            => ipcRenderer.invoke('pty:spawn', { cwd }),
    ptyWrite:  (id, data)     => ipcRenderer.send('pty:write',  { id, data }),
    ptyResize: (id, cols, rows) => ipcRenderer.send('pty:resize', { id, cols, rows }),
    ptyKill:   id             => ipcRenderer.send('pty:kill',   { id }),
    ptyInfo:   ids            => ipcRenderer.invoke('pty:info', ids),
    previewRemote:       (p, allow) => ipcRenderer.invoke('preview:remote', { path: p, allow }),
    onPreviewRemoteBlocked: cb => ipcRenderer.on('preview:remote-blocked', (_, msg) => cb(msg && msg.path)),
    issuesChatCommand: (slug, app, session, resume) => ipcRenderer.invoke('issues:chat-command', { slug, app, session, resume }),
    onShowHidden: cb => ipcRenderer.on('view:show-hidden', (_, msg) => cb(!!(msg && msg.on))),

    // Streaming PTY events
    onPtyData: cb => ipcRenderer.on('pty:data', (_, p) => cb(p)),
    onPtyExit: cb => ipcRenderer.on('pty:exit', (_, p) => cb(p)),

    // File watching (auto-reload)
    watchFile:     p  => ipcRenderer.invoke('fs:watch', p),
    unwatchFile:   p  => ipcRenderer.invoke('fs:unwatch', p),
    onFileChanged: cb => ipcRenderer.on('fs:changed', (_, p) => cb(p)),
  });

  console.log('[preload] window.api exposed OK');
} catch (err) {
  console.error('[preload] contextBridge.exposeInMainWorld FAILED:', err.message);
  console.error(err.stack);
}
