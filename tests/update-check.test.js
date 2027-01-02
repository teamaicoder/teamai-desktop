'use strict';

// Unit tests for main/update-check.js: versions, the once-a-day rule and what
// the notice offers. No network.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseVersion, isNewer, shouldCheck, updateOffer, loadState, saveState, DAY_MS } = require('../main/update-check');

const release = (tag, extra = {}) => ({ tag_name: tag, html_url: `https://github.com/teamaicoder/teamai-desktop/releases/tag/${tag}`, ...extra });

describe('parseVersion and isNewer', () => {
  test('parses plain and v-prefixed versions, rejects the rest', () => {
    expect(parseVersion('v0.1.2')).toEqual([0, 1, 2]);
    expect(parseVersion('0.1.2')).toEqual([0, 1, 2]);
    expect(parseVersion('0.1.2-beta.1')).toBeNull();
    expect(parseVersion('latest')).toBeNull();
    expect(parseVersion(null)).toBeNull();
  });

  test('compares numerically, and a bad side is never newer', () => {
    expect(isNewer('0.1.2', '0.1.1')).toBe(true);
    expect(isNewer('0.10.0', '0.9.9')).toBe(true);
    expect(isNewer('0.1.1', '0.1.1')).toBe(false);
    expect(isNewer('0.1.0', '0.1.1')).toBe(false);
    expect(isNewer('garbage', '0.1.1')).toBe(false);
    expect(isNewer('0.1.2', null)).toBe(false);
  });
});

describe('shouldCheck', () => {
  const now = 1_800_000_000_000;
  test('off by default, and never while off', () => {
    expect(shouldCheck(loadState('/nonexistent/update-check.json'), now)).toBe(false);
    expect(shouldCheck({ enabled: false, lastAt: null }, now)).toBe(false);
  });
  test('at most once a day when on', () => {
    expect(shouldCheck({ enabled: true, lastAt: null }, now)).toBe(true);
    expect(shouldCheck({ enabled: true, lastAt: now - DAY_MS + 60_000 }, now)).toBe(false);
    expect(shouldCheck({ enabled: true, lastAt: now - DAY_MS }, now)).toBe(true);
  });
  test('a clock set back doesn\'t stop checks for good', () => {
    expect(shouldCheck({ enabled: true, lastAt: now + DAY_MS * 30 }, now)).toBe(true);
  });
});

describe('updateOffer', () => {
  test('offers a newer release with its GitHub page', () => {
    expect(updateOffer(release('v0.1.2'), '0.1.1', null))
      .toEqual({ version: '0.1.2', url: 'https://github.com/teamaicoder/teamai-desktop/releases/tag/v0.1.2' });
  });
  test('nothing for the same or an older version', () => {
    expect(updateOffer(release('v0.1.1'), '0.1.1', null)).toBeNull();
    expect(updateOffer(release('v0.1.0'), '0.1.1', null)).toBeNull();
  });
  test('a dismissed version stays hidden, a later one shows', () => {
    expect(updateOffer(release('v0.1.2'), '0.1.1', '0.1.2')).toBeNull();
    expect(updateOffer(release('v0.1.3'), '0.1.1', '0.1.2')).toEqual(expect.objectContaining({ version: '0.1.3' }));
  });
  test('drafts, prereleases, bad tags and links off github.com are ignored', () => {
    expect(updateOffer(release('v0.1.2', { draft: true }), '0.1.1', null)).toBeNull();
    expect(updateOffer(release('v0.1.2', { prerelease: true }), '0.1.1', null)).toBeNull();
    expect(updateOffer(release('nightly'), '0.1.1', null)).toBeNull();
    expect(updateOffer(release('v0.1.2', { html_url: 'http://github.com/x' }), '0.1.1', null)).toBeNull();
    for (const html_url of ['https://github.com:8443/x', 'https://user@github.com/x', 'https://github.com.evil.example/x', 'javascript:alert(1)']) {
      expect(updateOffer(release('v0.1.2', { html_url }), '0.1.1', null)).toBeNull();
    }
    expect(updateOffer(release('v0.1.2', { html_url: 'https://evil.example/x' }), '0.1.1', null)).toBeNull();
    expect(updateOffer(release('v0.1.2', { html_url: 'not a url' }), '0.1.1', null)).toBeNull();
    expect(updateOffer(null, '0.1.1', null)).toBeNull();
  });
});

describe('state file', () => {
  test('round-trips, and a broken file reads as off', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-upd-'));
    const file = path.join(dir, 'update-check.json');
    saveState(file, { enabled: true, lastAt: 5, dismissed: '0.1.2', extra: 'dropped' });
    expect(loadState(file)).toEqual({ enabled: true, lastAt: 5, dismissed: '0.1.2' });
    fs.writeFileSync(file, '{not json');
    expect(loadState(file)).toEqual({ enabled: false, lastAt: null, dismissed: null });
    fs.rmSync(dir, { recursive: true, force: true });
  });
});

test('an unwritable state file is reported, not thrown', () => {
  const { saveState } = require('../main/update-check');
  expect(saveState('/nonexistent-dir/for-sure/update-check.json', { enabled: true })).toBe(false);
});
