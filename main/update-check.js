'use strict';

// "A new version is out" notice. Off until the user turns it on (Help ▸ Check
// for New Versions). When on, main asks GitHub's public releases API for the
// latest release at most once a day, sending no cookies, account or machine
// details, and the top bar shows a link to the release page. Nothing is
// downloaded or installed. Pure functions here; main.js does the fetch.

const fs = require('fs');

const RELEASES_URL = 'https://api.github.com/repos/teamaicoder/teamai-desktop/releases/latest';
const DAY_MS = 24 * 60 * 60 * 1000;

function parseVersion(v) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)$/.exec(String(v ?? '').trim());
  return m ? m.slice(1).map(Number) : null;
}

function isNewer(latest, current) {
  const a = parseVersion(latest);
  const b = parseVersion(current);
  if (!a || !b) return false;
  for (let i = 0; i < 3; i++) {
    if (a[i] !== b[i]) return a[i] > b[i];
  }
  return false;
}

const STATE_DEFAULT = () => ({ enabled: false, lastAt: null, dismissed: null });

function normalizeState(data) {
  const d = data && typeof data === 'object' ? data : {};
  return {
    enabled: d.enabled === true,
    lastAt: Number.isFinite(d.lastAt) ? d.lastAt : null,
    dismissed: parseVersion(d.dismissed) ? String(d.dismissed) : null,
  };
}

function loadState(file) {
  try {
    return normalizeState(JSON.parse(fs.readFileSync(file, 'utf8')));
  } catch {
    return STATE_DEFAULT();
  }
}

// Returns false if the state couldn't be written (the check still works, it
// just may ask again sooner)
function saveState(file, state) {
  try {
    fs.writeFileSync(file, JSON.stringify(normalizeState(state), null, 2));
    return true;
  } catch {
    return false;
  }
}

function shouldCheck(state, now) {
  if (!state.enabled) return false;
  return state.lastAt === null || now - state.lastAt >= DAY_MS || now < state.lastAt;
}

// What to show for a release from the API, or null for nothing.
function updateOffer(release, current, dismissed) {
  if (!release || typeof release !== 'object' || release.draft || release.prerelease) return null;
  const version = String(release.tag_name ?? '').replace(/^v/, '');
  if (!isNewer(version, current)) return null;
  if (dismissed && !isNewer(version, dismissed)) return null;
  let url;
  try { url = new URL(release.html_url); } catch { return null; }
  if (url.protocol !== 'https:' || url.hostname !== 'github.com' || url.port !== '' || url.username || url.password) return null;
  return { version, url: url.href };
}

module.exports = {
  RELEASES_URL, DAY_MS,
  parseVersion, isNewer, normalizeState, loadState, saveState, shouldCheck, updateOffer,
};
