'use strict';

// renderer/paths.js must match Node's path.posix for the calls the app makes
// (extname is lower-cased on purpose).

const path = require('path').posix;
const TacPaths = require('../renderer/paths');

const samples = [
  '/Users/me/project/README.md', '/Users/me/project/', '/', '', '.', '..', 'a', 'a/b', 'a//b', '/a/./b/../c',
  '/a/b/..', '../x/y', 'a/../../b', '/..', '/a/b.tar.GZ', '.bashrc', '/dir/.env', 'file.', '/x/y/',
  '//double/lead', 'no-ext', '/with space/Name.MD',
];

describe('TacPaths', () => {
  test.each(samples)('basename, dirname, extname and normalize match path.posix: %j', p => {
    expect(TacPaths.basename(p)).toBe(path.basename(p));
    expect(TacPaths.dirname(p)).toBe(path.dirname(p));
    expect(TacPaths.extname(p)).toBe(path.extname(p).toLowerCase());
    expect(TacPaths.normalize(p)).toBe(path.normalize(p));
  });

  test.each([
    ['/a/b', 'c.md'], ['/a/b/', '../c.md'], ['/a', '../../..', 'x'], ['a', 'b', '..', 'c'], ['/a/b', './'],
    ['', ''], ['/a', ''], ['/a/b', '/c'], ['.', 'x'], ['/docs', 'sub/../img.png'],
  ])('join matches path.posix: %j', (...parts) => {
    expect(TacPaths.join(...parts)).toBe(path.join(...parts));
  });

  test.each([
    '/tmp/plain/page.html', '/tmp/My Project/page (1).html', '/tmp/C#/notes #2.html', '/tmp/50% off/a%20b.html',
    "/tmp/O'Brien & co/ü.html", '/tmp/q?x=1/page.html', '/tmp/tab\there/p.html',
  ])('fileUrl names exactly that file: %j', p => {
    const url = TacPaths.fileUrl(p);
    expect(require('url').fileURLToPath(url)).toBe(p);
    expect(new URL(url).hash).toBe('');
    expect(new URL(url).search).toBe('');
  });
});
