'use strict';

// build/after-pack.js: Linux packages never ship group- or world-writable files.

const fs = require('fs');
const os = require('os');
const path = require('path');
const afterPack = require('../build/after-pack');

describe('after-pack', () => {
  let dir;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-pack-'));
    fs.mkdirSync(path.join(dir, 'locales'));
    fs.writeFileSync(path.join(dir, 'teamaicoder'), '');
    fs.writeFileSync(path.join(dir, 'locales', 'en-GB.pak'), '');
    fs.chmodSync(path.join(dir, 'teamaicoder'), 0o777);
    fs.chmodSync(path.join(dir, 'locales', 'en-GB.pak'), 0o666);
    fs.chmodSync(path.join(dir, 'locales'), 0o777);
    fs.symlinkSync('teamaicoder', path.join(dir, 'link'));
  });
  afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

  const mode = p => fs.statSync(path.join(dir, p)).mode & 0o7777;

  test('strips group and world write on Linux, keeping execute bits', async () => {
    await afterPack({ electronPlatformName: 'linux', appOutDir: dir });
    expect(mode('teamaicoder')).toBe(0o755);
    expect(mode('locales/en-GB.pak')).toBe(0o644);
    expect(mode('locales')).toBe(0o755);
    expect(mode('.') & 0o022).toBe(0);
  });

  test('leaves other platforms alone', async () => {
    await afterPack({ electronPlatformName: 'darwin', appOutDir: dir });
    expect(mode('teamaicoder')).toBe(0o777);
  });
});
