'use strict';

const path = require('path');
const { pathToFileURL } = require('url');
const { fileRequestAllowed, appScriptAllowed, permissionAllowed, statusPageTrusted } = require('../main/web-guards');

const url = p => pathToFileURL(p).href;
const HOME = '/home/u';

describe('fileRequestAllowed', () => {
  const page = url('/home/u/repo/docs/report.html');

  test('files in the page\'s folder and below', () => {
    expect(fileRequestAllowed(url('/home/u/repo/docs/style.css'), page, HOME)).toBe(true);
    expect(fileRequestAllowed(url('/home/u/repo/docs/img/a.png'), page, HOME)).toBe(true);
    expect(fileRequestAllowed(page, page, HOME)).toBe(true);
  });

  test('nothing above the page\'s folder, elsewhere, or hidden', () => {
    expect(fileRequestAllowed(url('/home/u/repo/secret.txt'), page, HOME)).toBe(false);
    expect(fileRequestAllowed(url('/home/u/.ssh/id_rsa'), page, HOME)).toBe(false);
    expect(fileRequestAllowed(url('/etc/passwd'), page, HOME)).toBe(false);
    expect(fileRequestAllowed('file:///home/u/repo/docs/../../.ssh/id_rsa', page, HOME)).toBe(false);
    expect(fileRequestAllowed(url('/home/u/repo/docs/.git/config'), page, HOME)).toBe(false);
    expect(fileRequestAllowed(url('/home/u/repo/docs/.env'), page, HOME)).toBe(false);
  });

  test('a page in the home folder or at the root loads only itself', () => {
    const inHome = url('/home/u/page.html');
    expect(fileRequestAllowed(url('/home/u/.ssh/id_rsa'), inHome, HOME)).toBe(false);
    expect(fileRequestAllowed(url('/home/u/Documents/a.txt'), inHome, HOME)).toBe(false);
    expect(fileRequestAllowed(url('/etc/passwd'), url('/page.html'), HOME)).toBe(false);
  });

  test('only file pages and file requests', () => {
    expect(fileRequestAllowed(url('/home/u/repo/docs/a.css'), 'https://example.com/', HOME)).toBe(false);
    expect(fileRequestAllowed('https://example.com/a.css', page, HOME)).toBe(false);
    expect(fileRequestAllowed(url('/home/u/repo/docs/a.css'), '', HOME)).toBe(false);
  });
});

describe('appScriptAllowed', () => {
  const appDir = '/opt/app/resources/app.asar';
  test('the app\'s own scripts only', () => {
    expect(appScriptAllowed(url(path.join(appDir, 'renderer/app.js')), appDir)).toBe(true);
    expect(appScriptAllowed(url('/home/u/repo/evil.js'), appDir)).toBe(false);
    expect(appScriptAllowed(url('/opt/app/resources/app.asar.evil/x.js'), appDir)).toBe(false);
    expect(appScriptAllowed('file:///opt/app/resources/app.asar/../evil.js', appDir)).toBe(false);
    expect(appScriptAllowed('https://example.com/x.js', appDir)).toBe(false);
  });
});

describe('permissionAllowed', () => {
  test('copying and full screen only', () => {
    expect(permissionAllowed('clipboard-sanitized-write')).toBe(true);
    expect(permissionAllowed('fullscreen')).toBe(true);
    for (const p of ['media', 'geolocation', 'notifications', 'clipboard-read', 'openExternal', 'midi', 'hid', 'serial', 'usb']) {
      expect(permissionAllowed(p)).toBe(false);
    }
  });
});

describe('statusPageTrusted', () => {
  test('a local board, or a page on the configured board\'s site', () => {
    expect(statusPageTrusted('file:///home/u/board/index.html?in=teamaicoder', 'file:///home/u/board/index.html')).toBe(true);
    expect(statusPageTrusted('https://board.example.com/other', 'https://board.example.com/')).toBe(true);
  });
  test('not a page the user followed a link to', () => {
    expect(statusPageTrusted('https://evil.example.net/', 'https://board.example.com/')).toBe(false);
    expect(statusPageTrusted('https://evil.example.net/', 'file:///home/u/board/index.html')).toBe(false);
    expect(statusPageTrusted('https://evil.example.net/', null)).toBe(false);
    expect(statusPageTrusted('data:text/html,x', 'file:///home/u/board.html')).toBe(false);
    expect(statusPageTrusted('', 'file:///home/u/board.html')).toBe(false);
  });
});
