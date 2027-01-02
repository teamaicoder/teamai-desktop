'use strict';

// Unit tests for main/github-auth.js: the device flow against a fake fetch,
// and the token store against a fake safeStorage. No network, no keychain.

const fs = require('fs');
const os = require('os');
const path = require('path');
const {
  githubClientId, revokeUrl, requestDeviceCode, pollForToken, fetchAccount,
  keychainAvailable, createTokenStore, SignInError,
} = require('../main/github-auth');

function jsonResponse(body, status = 200) {
  return { status, ok: status >= 200 && status < 300, json: async () => body };
}

// A fetch that answers from a queue, and records each request
function fakeFetch(answers) {
  const calls = [];
  const fetch = async (url, opts = {}) => {
    calls.push({ url, opts });
    const next = answers.shift();
    if (!next) throw new Error(`unexpected request ${url}`);
    return typeof next === 'function' ? next(url, opts) : next;
  };
  return { fetch, calls };
}

describe('githubClientId', () => {
  test('takes the env override, then package.json, and rejects anything odd', () => {
    expect(githubClientId({ teamaicoder: { githubClientId: 'Ov23liAbc' } }, {})).toBe('Ov23liAbc');
    expect(githubClientId({ teamaicoder: { githubClientId: 'Ov23liAbc' } }, { TAC_GITHUB_CLIENT_ID: 'Iv1.x9' })).toBe('Iv1.x9');
    expect(githubClientId({ teamaicoder: { githubClientId: '' } }, {})).toBeNull();
    expect(githubClientId({}, {})).toBeNull();
    expect(githubClientId({}, { TAC_GITHUB_CLIENT_ID: 'a b/c' })).toBeNull();
  });

  test('revokeUrl points at the app on GitHub', () => {
    expect(revokeUrl('Ov23liAbc')).toBe('https://github.com/settings/connections/applications/Ov23liAbc');
  });
});

describe('requestDeviceCode', () => {
  test('posts the client ID and returns the code to show', async () => {
    const { fetch, calls } = fakeFetch([jsonResponse({
      device_code: 'dev123', user_code: 'ABCD-1234', verification_uri: 'https://github.com/login/device',
      expires_in: 899, interval: 5,
    })]);
    const code = await requestDeviceCode({ fetch, clientId: 'cid' });
    expect(code).toEqual({ deviceCode: 'dev123', userCode: 'ABCD-1234', verificationUri: 'https://github.com/login/device', expiresIn: 899, interval: 5 });
    expect(calls[0].url).toBe('https://github.com/login/device/code');
    expect(calls[0].opts.method).toBe('POST');
    expect(calls[0].opts.headers.Accept).toBe('application/json');
    const sent = new URLSearchParams(calls[0].opts.body);
    expect(sent.get('client_id')).toBe('cid');
    expect(sent.has('client_secret')).toBe(false);
  });

  test('a GitHub error becomes a plain message', async () => {
    const { fetch } = fakeFetch([jsonResponse({ error: 'device_flow_disabled' }, 400)]);
    await expect(requestDeviceCode({ fetch, clientId: 'cid' })).rejects.toThrow('Device sign-in is turned off');
  });

  test.each([
    'http://evil.example/', 'https://evil.example/login/device', 'https://github.com.evil.example/', 'https://github.com:8443/login/device',
    'https://user@github.com/login/device', 'http://github.com/login/device', 'javascript:alert(1)', 'not a url',
  ])('a verification page that isn\'t https://github.com is refused: %s', async uri => {
    const { fetch } = fakeFetch([jsonResponse({ device_code: 'd', user_code: 'u', verification_uri: uri })]);
    await expect(requestDeviceCode({ fetch, clientId: 'cid' })).rejects.toMatchObject({ code: 'bad_response' });
  });

  test('a page that isn\'t JSON is refused', async () => {
    const { fetch } = fakeFetch([{ status: 502, ok: false, json: async () => { throw new Error('html'); } }]);
    await expect(requestDeviceCode({ fetch, clientId: 'cid' })).rejects.toMatchObject({ code: 'bad_response' });
  });
});

describe('pollForToken', () => {
  const base = { clientId: 'cid', deviceCode: 'dev123', interval: 5, expiresIn: 900 };

  test('waits while pending, slows down when asked, then returns the token', async () => {
    const waits = [];
    const { fetch, calls } = fakeFetch([
      jsonResponse({ error: 'authorization_pending' }),
      jsonResponse({ error: 'slow_down', interval: 10 }),
      jsonResponse({ access_token: 'gho_token', token_type: 'bearer', scope: '' }),
    ]);
    const token = await pollForToken({ ...base, fetch, sleep: async ms => { waits.push(ms); } });
    expect(token).toBe('gho_token');
    expect(waits).toEqual([5000, 5000, 10000]);
    expect(calls[0].url).toBe('https://github.com/login/oauth/access_token');
    const sent = new URLSearchParams(calls[0].opts.body);
    expect(sent.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:device_code');
    expect(sent.get('device_code')).toBe('dev123');
  });

  test('slow_down without an interval adds 5 seconds', async () => {
    const waits = [];
    const { fetch } = fakeFetch([jsonResponse({ error: 'slow_down' }), jsonResponse({ access_token: 't' })]);
    await pollForToken({ ...base, fetch, sleep: async ms => { waits.push(ms); } });
    expect(waits).toEqual([5000, 10000]);
  });

  test('denied and expired codes stop with a message', async () => {
    const denied = fakeFetch([jsonResponse({ error: 'access_denied' })]);
    await expect(pollForToken({ ...base, fetch: denied.fetch, sleep: async () => {} })).rejects.toThrow('cancelled on GitHub');
    const expired = fakeFetch([jsonResponse({ error: 'expired_token' })]);
    await expect(pollForToken({ ...base, fetch: expired.fetch, sleep: async () => {} })).rejects.toMatchObject({ code: 'expired_token' });
  });

  test('stops once the code has run out, without asking GitHub again', async () => {
    let t = 0;
    const { fetch, calls } = fakeFetch([jsonResponse({ error: 'authorization_pending' })]);
    const sleep = async ms => { t += ms; };
    await expect(pollForToken({ ...base, expiresIn: 8, fetch, sleep, now: () => t })).rejects.toMatchObject({ code: 'expired_token' });
    expect(calls).toHaveLength(1);
  });

  test('cancelling stops the loop, even if the token arrives meanwhile', async () => {
    let cancelled = false;
    const { fetch } = fakeFetch([() => { cancelled = true; return jsonResponse({ access_token: 't' }); }]);
    await expect(pollForToken({ ...base, fetch, sleep: async () => {}, isCancelled: () => cancelled }))
      .rejects.toMatchObject({ code: 'cancelled' });
  });
});

describe('fetchAccount', () => {
  test('returns the login and name, sending the token as a bearer header', async () => {
    const { fetch, calls } = fakeFetch([jsonResponse({ login: 'octo-cat', name: 'Octo Cat', id: 1 })]);
    const account = await fetchAccount({ fetch, token: 'gho_t', userAgent: 'TeamAICoder/0.1.1' });
    expect(account).toEqual({ login: 'octo-cat', name: 'Octo Cat', htmlUrl: 'https://github.com/octo-cat' });
    expect(calls[0].url).toBe('https://api.github.com/user');
    expect(calls[0].opts.headers.Authorization).toBe('Bearer gho_t');
    expect(calls[0].opts.headers['User-Agent']).toBe('TeamAICoder/0.1.1');
  });

  test('401 means the token was revoked: null', async () => {
    const { fetch } = fakeFetch([jsonResponse({ message: 'Bad credentials' }, 401)]);
    await expect(fetchAccount({ fetch, token: 't' })).resolves.toBeNull();
  });

  test('other failures throw, so a signed-in user isn\'t signed out by an outage', async () => {
    const { fetch } = fakeFetch([jsonResponse({}, 503)]);
    await expect(fetchAccount({ fetch, token: 't' })).rejects.toBeInstanceOf(SignInError);
  });
});

describe('token store', () => {
  const fakeSafe = (backend = 'gnome_libsecret', available = true) => ({
    isEncryptionAvailable: () => available,
    getSelectedStorageBackend: () => backend,
    encryptString: s => Buffer.from(`enc:${Buffer.from(s).toString('base64')}`),
    decryptString: b => Buffer.from(b.toString().replace(/^enc:/, ''), 'base64').toString(),
  });
  let dir, file;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-gh-'));
    file = path.join(dir, 'github-token.bin');
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  test('keychainAvailable refuses Linux\'s fixed-key fallback', () => {
    expect(keychainAvailable(fakeSafe('gnome_libsecret'), 'linux')).toBe(true);
    expect(keychainAvailable(fakeSafe('basic_text'), 'linux')).toBe(false);
    expect(keychainAvailable(fakeSafe('basic_text', false), 'darwin')).toBe(false);
    expect(keychainAvailable(fakeSafe('unknown'), 'darwin')).toBe(true);
  });

  test('saves encrypted, owner-only, and loads it back in a new store', () => {
    const store = createTokenStore({ safeStorage: fakeSafe(), file, platform: 'darwin' });
    expect(store.save('gho_secret')).toBe(true);
    expect(fs.readFileSync(file, 'utf8')).not.toContain('gho_secret');
    expect(fs.statSync(file).mode & 0o777).toBe(0o600);
    expect(createTokenStore({ safeStorage: fakeSafe(), file, platform: 'darwin' }).load()).toBe('gho_secret');
  });

  test('clear removes the file', () => {
    const store = createTokenStore({ safeStorage: fakeSafe(), file, platform: 'darwin' });
    store.save('t');
    store.clear();
    expect(fs.existsSync(file)).toBe(false);
    expect(store.load()).toBeNull();
  });

  test('without a real keychain the token is kept for this run only', () => {
    const store = createTokenStore({ safeStorage: fakeSafe('basic_text'), file, platform: 'linux' });
    expect(store.persistent()).toBe(false);
    expect(store.save('t')).toBe(false);
    expect(store.load()).toBe('t');
    expect(fs.existsSync(file)).toBe(false);
  });

  test('an unreadable file loads as signed out', () => {
    fs.writeFileSync(file, 'garbage');
    const safe = { ...fakeSafe(), decryptString: () => { throw new Error('bad'); } };
    expect(createTokenStore({ safeStorage: safe, file, platform: 'darwin' }).load()).toBeNull();
  });
});
