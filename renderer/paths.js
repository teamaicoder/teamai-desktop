'use strict';

// POSIX path helpers for the renderer (window.TacPaths). The main window is
// sandboxed, so neither it nor its preload can load Node's path module; these
// match path.posix for the calls the app makes. Also require()d by the unit
// tests, which compare them with Node's path.posix.

(function (root) {
  function normalizeParts(parts, absolute) {
    const out = [];
    for (const part of parts) {
      if (!part || part === '.') continue;
      if (part === '..') {
        if (out.length && out[out.length - 1] !== '..') out.pop();
        else if (!absolute) out.push('..');
        continue;
      }
      out.push(part);
    }
    return out;
  }

  function normalize(p) {
    const s = String(p);
    if (s === '') return '.';
    const absolute = s.startsWith('/');
    const trailing = s.endsWith('/');
    let body = normalizeParts(s.split('/'), absolute).join('/');
    if (!body && !absolute) body = '.';
    if (body && trailing) body += '/';
    return (absolute ? '/' : '') + body;
  }

  function join(...parts) {
    const joined = parts.map(String).filter(p => p !== '').join('/');
    return joined === '' ? '.' : normalize(joined);
  }

  function trimTrailing(s) {
    let end = s.length;
    while (end > 1 && s[end - 1] === '/') end--;
    return s.slice(0, end);
  }

  function basename(p) {
    const s = trimTrailing(String(p));
    if (s === '/') return '';
    return s.slice(s.lastIndexOf('/') + 1);
  }

  // Node's path.posix.dirname algorithm
  function dirname(p) {
    const s = String(p);
    if (s.length === 0) return '.';
    const hasRoot = s[0] === '/';
    let end = -1;
    let matchedSlash = true;
    for (let i = s.length - 1; i >= 1; i--) {
      if (s[i] === '/') {
        if (!matchedSlash) { end = i; break; }
      } else {
        matchedSlash = false;
      }
    }
    if (end === -1) return hasRoot ? '/' : '.';
    if (hasRoot && end === 1) return '//';
    return s.slice(0, end);
  }

  // Lower-cased, as the app compares extensions case-insensitively
  function extname(p) {
    const base = basename(p);
    if (base === '..') return '';
    const i = base.lastIndexOf('.');
    return i <= 0 ? '' : base.slice(i).toLowerCase();
  }

  // A file:// URL for an absolute path, each part percent-encoded so names with
  // #, %, ? or spaces load the file itself (url.pathToFileURL, for the renderer)
  function fileUrl(p) {
    return 'file://' + String(p).split('/').map(encodeURIComponent).join('/');
  }

  const api = { normalize, join, basename, dirname, extname, fileUrl };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TacPaths = api;
})(typeof window !== 'undefined' ? window : globalThis);
