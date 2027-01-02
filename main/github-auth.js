'use strict';

// GitHub sign-in with the OAuth device flow, and the token store behind it.
// No Electron imports: fetch, safeStorage, sleep and paths are passed in, so the
// unit tests drive it with fakes. CLAUDE.md ("GitHub sign-in") has the design.

const fs = require('fs');

const GITHUB_URL = 'https://github.com';
const GITHUB_API_URL = 'https://api.github.com';
const DEVICE_GRANT = 'urn:ietf:params:oauth:grant-type:device_code';

// Signing in only shows who you are, which needs no scope. Later features ask
// for more (read:project for boards) when they ship.
const SIGN_IN_SCOPE = '';

// The OAuth App's client ID is public (the device flow has no client secret).
// TAC_GITHUB_CLIENT_ID overrides the one in package.json, for testing a build
// against another OAuth App. Without either, sign-in says it isn't set up.
function githubClientId(pkg, env = process.env) {
  const id = (env.TAC_GITHUB_CLIENT_ID || pkg?.teamaicoder?.githubClientId || '').trim();
  return /^[A-Za-z0-9._-]{1,64}$/.test(id) ? id : null;
}

function revokeUrl(clientId) {
  return `${GITHUB_URL}/settings/connections/applications/${encodeURIComponent(clientId)}`;
}

class SignInError extends Error {
  constructor(code, message) {
    super(message);
    this.code = code;
  }
}

async function postForm(fetch, url, fields) {
  const res = await fetch(url, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
  });
  let body = null;
  try { body = await res.json(); } catch { }
  if (!body || typeof body !== 'object') throw new SignInError('bad_response', `GitHub answered ${res.status} without JSON`);
  return body;
}

// The device page the user is sent to must be on github.com, over https
function isGithubPage(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname === 'github.com' && u.port === '' && !u.username && !u.password;
  } catch {
    return false;
  }
}

// Step 1: ask GitHub for a user code. Returns what the user needs to see.
async function requestDeviceCode({ fetch, clientId, scope = SIGN_IN_SCOPE, baseUrl = GITHUB_URL }) {
  const body = await postForm(fetch, `${baseUrl}/login/device/code`, { client_id: clientId, scope });
  if (body.error) throw new SignInError(body.error, deviceErrorMessage(body.error, body.error_description));
  const { device_code, user_code, verification_uri, expires_in, interval } = body;
  if (!device_code || !user_code || !isGithubPage(verification_uri)) {
    throw new SignInError('bad_response', 'GitHub sent an incomplete device code');
  }
  return {
    deviceCode: device_code,
    userCode: user_code,
    verificationUri: verification_uri,
    expiresIn: Number(expires_in) || 900,
    interval: Number(interval) || 5,
  };
}

function deviceErrorMessage(code, description) {
  switch (code) {
    case 'expired_token': return 'The code expired before it was entered. Sign in again for a new one.';
    case 'access_denied': return 'Sign-in was cancelled on GitHub.';
    case 'device_flow_disabled': return 'Device sign-in is turned off for this GitHub app.';
    case 'incorrect_client_credentials': return "GitHub doesn't recognise this app's client ID.";
    default: return description || `GitHub refused the sign-in (${code}).`;
  }
}

// Step 2: poll until the user has entered the code, following GitHub's
// interval and slow_down rules. Resolves to the access token.
async function pollForToken({ fetch, clientId, deviceCode, interval = 5, expiresIn = 900, baseUrl = GITHUB_URL, sleep, now = Date.now, isCancelled = () => false }) {
  const deadline = now() + expiresIn * 1000;
  let wait = interval;
  for (;;) {
    await sleep(wait * 1000);
    if (isCancelled()) throw new SignInError('cancelled', 'Sign-in cancelled.');
    if (now() > deadline) throw new SignInError('expired_token', deviceErrorMessage('expired_token'));
    const body = await postForm(fetch, `${baseUrl}/login/oauth/access_token`, {
      client_id: clientId, device_code: deviceCode, grant_type: DEVICE_GRANT,
    });
    if (isCancelled()) throw new SignInError('cancelled', 'Sign-in cancelled.');
    if (body.access_token) return body.access_token;
    if (body.error === 'authorization_pending') continue;
    if (body.error === 'slow_down') { wait = Number(body.interval) || wait + 5; continue; }
    throw new SignInError(body.error || 'bad_response', deviceErrorMessage(body.error || 'bad_response', body.error_description));
  }
}

// The account behind a token, or null if GitHub no longer accepts it.
async function fetchAccount({ fetch, token, apiUrl = GITHUB_API_URL, userAgent = 'TeamAICoder' }) {
  const res = await fetch(`${apiUrl}/user`, {
    headers: { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'User-Agent': userAgent },
  });
  if (res.status === 401) return null;
  if (!res.ok) throw new SignInError('api_error', `GitHub answered ${res.status}`);
  const u = await res.json();
  if (!u || typeof u.login !== 'string') throw new SignInError('bad_response', 'GitHub sent no account');
  return { login: u.login, name: typeof u.name === 'string' ? u.name : '', htmlUrl: `${GITHUB_URL}/${encodeURIComponent(u.login)}` };
}

// ── Token store ───────────────────────────────────────────────────────────────
// The token is encrypted with Electron safeStorage, whose key lives in the
// macOS Keychain (or the Linux secret service), and the ciphertext is written
// to one file in userData. It is never put in prefs, logs or the renderer.
// With no real keychain (Linux without a secret service, where safeStorage
// falls back to a fixed key) the token is kept in memory only, for this run.

function keychainAvailable(safeStorage, platform = process.platform) {
  if (!safeStorage?.isEncryptionAvailable()) return false;
  if (platform === 'linux' && typeof safeStorage.getSelectedStorageBackend === 'function') {
    const backend = safeStorage.getSelectedStorageBackend();
    if (backend === 'basic_text' || backend === 'unknown') return false;
  }
  return true;
}

function createTokenStore({ safeStorage, file, platform = process.platform }) {
  let memory = null;
  const persistent = () => keychainAvailable(safeStorage, platform);
  return {
    persistent,
    load() {
      if (memory) return memory;
      if (!persistent()) return null;
      try {
        memory = safeStorage.decryptString(fs.readFileSync(file)) || null;
      } catch {
        memory = null;
      }
      return memory;
    },
    save(token) {
      memory = token;
      if (!persistent()) return false;
      fs.writeFileSync(file, safeStorage.encryptString(token), { mode: 0o600 });
      return true;
    },
    clear() {
      memory = null;
      fs.rmSync(file, { force: true });
    },
  };
}

module.exports = {
  GITHUB_URL, GITHUB_API_URL, SIGN_IN_SCOPE,
  githubClientId, revokeUrl, SignInError,
  requestDeviceCode, pollForToken, fetchAccount, deviceErrorMessage,
  keychainAvailable, createTokenStore,
};
