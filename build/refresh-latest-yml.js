'use strict';

// Refresh the sha512 and size of each file listed in electron-builder's
// latest-mac.yml from the file on disk. The release workflow staples a
// notarisation ticket to each .dmg after electron-builder wrote the YAML,
// which changes those files.
// Usage: node build/refresh-latest-yml.js <latest-mac.yml> <dir>

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

// yml: the YAML text. stat(name) → { sha512, size } for a file in the dir.
// Rewrites each `- url:` entry's sha512/size, and the top-level sha512 of
// `path:`. Lines electron-builder doesn't write are kept as they are.
function refreshLatestYml(yml, stat) {
  const lines = yml.split('\n');
  let current = null;
  let top = null;
  const pathLine = lines.find(l => /^path: /.test(l));
  if (pathLine) top = stat(pathLine.slice('path: '.length).trim());
  return lines.map(line => {
    let m;
    if ((m = line.match(/^(\s*)- url: (.+)$/))) { current = stat(m[2].trim()); return line; }
    if (current && (m = line.match(/^(\s+)sha512: /))) return `${m[1]}sha512: ${current.sha512}`;
    if (current && (m = line.match(/^(\s+)size: /))) return `${m[1]}size: ${current.size}`;
    if (/^\S/.test(line)) current = null;
    if (top && /^sha512: /.test(line)) return `sha512: ${top.sha512}`;
    return line;
  }).join('\n');
}

function fileStat(dir) {
  return name => {
    const buf = fs.readFileSync(path.join(dir, name));
    return { sha512: crypto.createHash('sha512').update(buf).digest('base64'), size: buf.length };
  };
}

if (require.main === module) {
  const [yml, dir] = process.argv.slice(2);
  if (!yml || !dir) { console.error('usage: refresh-latest-yml.js <latest-mac.yml> <dir>'); process.exit(2); }
  fs.writeFileSync(yml, refreshLatestYml(fs.readFileSync(yml, 'utf8'), fileStat(dir)));
  console.log(`refresh-latest-yml: updated ${yml}`);
}

module.exports = { refreshLatestYml };
