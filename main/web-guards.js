'use strict';

// Limits on what pages inside the app may load and ask for. No Electron
// imports, so the rules are unit-tested directly; main.js attaches them to the
// sessions.

const path = require('path');
const { fileURLToPath } = require('url');

function filePath(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'file:' ? fileURLToPath(u) : null;
  } catch { return null; }
}

function inside(dir, p) {
  const rel = path.relative(dir, p);
  return rel !== '' && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel : null;
}

// A local page shown in a browser tab may load files from its own folder and
// the folders below it, but not hidden files or folders, and nothing at all
// when the page sits directly in the home folder or at the root (which would
// put every file below it in reach).
function fileRequestAllowed(requestUrl, pageUrl, home) {
  const req = filePath(requestUrl);
  const page = filePath(pageUrl);
  if (!req || !page) return false;
  const dir = path.dirname(page);
  if (dir === path.parse(dir).root || path.resolve(dir) === path.resolve(home)) return req === page;
  if (req === page) return true;
  const rel = inside(dir, req);
  if (!rel) return false;
  return !rel.split(path.sep).some(part => part.startsWith('.'));
}

// The main window runs only the app's own scripts
function appScriptAllowed(url, appDir) {
  const p = filePath(url);
  return !!p && !!inside(appDir, p);
}

// Permissions pages may have without asking. Everything else (camera,
// microphone, location, notifications, reading the clipboard, …) is refused.
const ALLOWED_PERMISSIONS = new Set(['clipboard-sanitized-write', 'fullscreen']);

function permissionAllowed(permission) {
  return ALLOWED_PERMISSIONS.has(permission);
}

// teamaicoder:// links are acted on only while a Status tab shows a local page
// (the board the user's own command wrote) or a page on the configured board's
// own site. A page the user followed a link to elsewhere can't use them.
function statusPageTrusted(pageUrl, configuredPage) {
  let page, configured;
  try { page = new URL(pageUrl); } catch { return false; }
  if (page.protocol === 'file:') return true;
  if (page.protocol !== 'http:' && page.protocol !== 'https:') return false;
  try { configured = new URL(configuredPage); } catch { return false; }
  return page.origin === configured.origin;
}

module.exports = { fileRequestAllowed, appScriptAllowed, permissionAllowed, statusPageTrusted, ALLOWED_PERMISSIONS };
