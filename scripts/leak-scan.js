#!/usr/bin/env node
'use strict';

// Leak scan for this public repo (test plan: "Security" on every PR).
//
// Fails if a tracked file holds something that identifies a private machine,
// account or person: tailnet hostnames and addresses, personal home-folder
// paths, AWS account IDs in ARNs and registry hosts, Apple team IDs, access
// keys and tokens, private keys, or a private planning file (RELEASE.md,
// PRODUCT.md, MARKETING.md, TODO*.md, ROADMAP*.md; docs/roadmap.md is public).
//
// The rules are patterns, not a list of the real values, so publishing them
// gives nothing away. For exact strings (private repo names, a real account
// number), keep a list outside the repo, one string per line, and run:
//   LEAK_SCAN_DENY_FILE=~/private/deny-list.txt node scripts/leak-scan.js
//
// A line that must contain a match (a test of this scanner) can end with the
// marker `leak-scan:allow`.
//
// Usage: node scripts/leak-scan.js [file ...]   (default: every tracked file)
// Exit status: 0 clean, 1 findings, 2 could not run.

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ALLOW_MARKER = 'leak-scan:allow';

// Home-folder names that are clearly placeholders in docs and tests
const PLACEHOLDER_USERS = new Set([
  'u', 'me', 'you', 'user', 'username', 'name', 'runner', 'example', 'someone', 'test', 'tester', 'alice', 'bob',
  '<you>', '<user>', '<username>', '$user', '${user}', 'shared',
]);

const RULES = [
  { id: 'tailnet-host', what: 'a Tailscale tailnet hostname', re: /\b[a-z0-9-]+\.ts\.net\b/gi },
  {
    id: 'tailnet-ip', what: 'a Tailscale address (the 100.64/10 range)',
    re: /\b100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.\d{1,3}\.\d{1,3}\b/g,
  },
  {
    id: 'home-path', what: 'a personal home-folder path',
    re: /(?:\/Users|\/home)\/([A-Za-z0-9._$<>{}-]+)/g,
    keep: m => !PLACEHOLDER_USERS.has(m[1].toLowerCase()),
  },
  { id: 'aws-account', what: 'an AWS account ID', re: /\barn:aws[a-z-]*:[a-z0-9-]*:[a-z0-9-]*:\d{12}\b|\b\d{12}\.dkr\.ecr\.[a-z0-9-]+\.amazonaws\.com\b/g },
  { id: 'aws-key', what: 'an AWS access key ID', re: /\b(?:AKIA|ASIA)[0-9A-Z]{16}\b/g },
  {
    id: 'apple-team', what: 'an Apple team ID',
    re: /\b(?:DEVELOPMENT_TEAM|teamId|TeamIdentifier|APPLE_TEAM_ID|team[_-]?id)["']?\s*[:=]\s*["']?([A-Z0-9]{10})\b/g,
  },
  { id: 'github-token', what: 'a GitHub token', re: /\b(?:gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/g },
  { id: 'api-key', what: 'an API key', re: /\b(?:sk-ant-[A-Za-z0-9_-]{20,}|sk-[A-Za-z0-9]{32,}|xox[abposr]-[A-Za-z0-9-]{10,})\b/g },
  { id: 'private-key', what: 'a private key', re: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g },
];

const PLANNING_FILE = /^(RELEASE|PRODUCT|MARKETING)\.md$|^(TODO|ROADMAP).*\.md$/i;
const PUBLIC_PLANNING = new Set(['docs/roadmap.md']);

// Files never read: binaries and vendored or generated code
const SKIP = [/^renderer\/vendor\//, /^package-lock\.json$/, /\.(png|jpe?g|gif|ico|icns|pdf|woff2?|ttf|zip|dmg)$/i];

function planningFileFinding(file) {
  if (PUBLIC_PLANNING.has(file) || !PLANNING_FILE.test(path.basename(file))) return null;
  return { file, line: 0, rule: 'planning-file', what: 'a private planning file', text: path.basename(file) };
}

// Findings in one file's text. denyStrings: exact strings from a private list.
function scanText(file, text, denyStrings = []) {
  const findings = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, i) => {
    if (line.includes(ALLOW_MARKER)) return;
    for (const rule of RULES) {
      rule.re.lastIndex = 0;
      for (const m of line.matchAll(rule.re)) {
        if (rule.keep && !rule.keep(m)) continue;
        findings.push({ file, line: i + 1, rule: rule.id, what: rule.what, text: m[0] });
      }
    }
    for (const s of denyStrings) {
      if (line.toLowerCase().includes(s.toLowerCase())) {
        findings.push({ file, line: i + 1, rule: 'deny-list', what: 'a string from the private deny list', text: '(hidden)' });
      }
    }
  });
  return findings;
}

function readDenyList(file) {
  if (!file) return [];
  return fs.readFileSync(file, 'utf8').split(/\r?\n/).map(s => s.trim()).filter(s => s && !s.startsWith('#'));
}

function trackedFiles(cwd) {
  return execFileSync('git', ['ls-files', '-z'], { cwd, encoding: 'utf8' }).split('\0').filter(Boolean);
}

function scanFiles(files, { cwd = process.cwd(), denyStrings = [] } = {}) {
  const findings = [];
  for (const file of files) {
    const rel = path.relative(cwd, path.resolve(cwd, file)).split(path.sep).join('/');
    const planning = planningFileFinding(rel);
    if (planning) findings.push(planning);
    if (SKIP.some(re => re.test(rel))) continue;
    let buf;
    try { buf = fs.readFileSync(path.resolve(cwd, file)); } catch { continue; }
    if (buf.includes(0)) continue;   // binary
    findings.push(...scanText(rel, buf.toString('utf8'), denyStrings));
  }
  return findings;
}

function main(argv) {
  const cwd = process.cwd();
  let denyStrings;
  try {
    denyStrings = readDenyList(process.env.LEAK_SCAN_DENY_FILE);
  } catch (e) {
    console.error(`leak-scan: can't read LEAK_SCAN_DENY_FILE: ${e.message}`);
    return 2;
  }
  let files;
  try {
    files = argv.length ? argv : trackedFiles(cwd);
  } catch (e) {
    console.error(`leak-scan: can't list tracked files: ${e.message}`);
    return 2;
  }
  const findings = scanFiles(files, { cwd, denyStrings });
  for (const f of findings) console.log(`${f.file}${f.line ? `:${f.line}` : ''}: ${f.what} [${f.rule}]: ${f.text}`);
  console.log(findings.length
    ? `leak-scan: ${findings.length} finding(s) in ${files.length} files. Remove them, or mark a deliberate test line with ${ALLOW_MARKER}.`
    : `leak-scan: clean (${files.length} files${denyStrings.length ? `, ${denyStrings.length} private strings` : ''}).`);
  return findings.length ? 1 : 0;
}

if (require.main === module) process.exit(main(process.argv.slice(2)));

module.exports = { RULES, ALLOW_MARKER, scanText, scanFiles, planningFileFinding, readDenyList };
