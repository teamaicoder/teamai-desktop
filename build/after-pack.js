'use strict';

// electron-builder afterPack hook. On Linux, the packaged files keep the modes
// they had on the build machine, and Electron's own files can arrive world-
// writable (666/777). Installed under /opt, that would let any local user
// replace the app. Strip group and world write from everything before the
// .deb is made. chrome-sandbox's final mode is set by the .deb's postinst.

const fs = require('fs');
const path = require('path');

function stripWrite(dir) {
  let changed = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    const mode = fs.statSync(p).mode & 0o7777;
    const safe = mode & ~0o022;
    if (safe !== mode) { fs.chmodSync(p, safe); changed++; }
    if (entry.isDirectory()) changed += stripWrite(p);
  }
  const mode = fs.statSync(dir).mode & 0o7777;
  if (mode & 0o022) { fs.chmodSync(dir, mode & ~0o022); changed++; }
  return changed;
}

async function afterPack(context) {
  if (context.electronPlatformName !== 'linux') return;
  const changed = stripWrite(context.appOutDir);
  console.log(`  • after-pack: removed group/world write from ${changed} paths`);
}

module.exports = afterPack;
module.exports.default = afterPack;
module.exports.stripWrite = stripWrite;
