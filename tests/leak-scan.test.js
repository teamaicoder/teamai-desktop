'use strict';

// Unit tests for scripts/leak-scan.js. Every sample below is made up; lines
// that must contain a match carry the allow marker so the repo scan stays clean.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { scanText, scanFiles, planningFileFinding, readDenyList, ALLOW_MARKER } = require('../scripts/leak-scan');

// Strip the marker so scanText sees the sample as a real line would read
const sample = s => s.replace(` // ${ALLOW_MARKER}`, '');
const rules = text => scanText('f.txt', sample(text)).map(f => f.rule);

describe('leak-scan rules', () => {
  test('tailnet hostnames and addresses', () => {
    expect(rules('open https://box.tail0000ab.ts.net:8443/x // leak-scan:allow')).toEqual(['tailnet-host']);
    expect(rules('ssh 100.101.102.103 // leak-scan:allow')).toEqual(['tailnet-ip']);
    expect(rules('ssh 100.63.1.1 and 100.128.1.1 and 10.0.0.1')).toEqual([]);
  });

  test('personal home folders, but not placeholders', () => {
    expect(rules('cd /Users/jsmith/code // leak-scan:allow')).toEqual(['home-path']);
    expect(rules('cd /home/jsmith/code // leak-scan:allow')).toEqual(['home-path']);
    expect(rules('cd /Users/you/code; ls /home/me; ~/Library/Application Support')).toEqual([]);
  });

  test('AWS account IDs, access keys and other credentials', () => {
    expect(rules('arn:aws:iam::123456789012:role/x // leak-scan:allow')).toEqual(['aws-account']);
    expect(rules('123456789012.dkr.ecr.ap-southeast-2.amazonaws.com/app // leak-scan:allow')).toEqual(['aws-account']);
    expect(rules('id AKIAABCDEFGHIJKLMNOP // leak-scan:allow')).toEqual(['aws-key']);
    expect(rules(`token ghp_${'a'.repeat(36)} // leak-scan:allow`)).toEqual(['github-token']);
    expect(rules(`key sk-ant-${'b'.repeat(24)} // leak-scan:allow`)).toEqual(['api-key']);
    expect(rules('-----BEGIN OPENSSH PRIVATE KEY----- // leak-scan:allow')).toEqual(['private-key']);
    expect(rules('an order number 123456789012 on its own')).toEqual([]);
  });

  test('Apple team IDs where a team is set', () => {
    expect(rules('DEVELOPMENT_TEAM = AB12CD34EF; // leak-scan:allow')).toEqual(['apple-team']);
    expect(rules('"teamId": "AB12CD34EF" // leak-scan:allow')).toEqual(['apple-team']);
    expect(rules('APPLE_TEAM_ID: ${{ secrets.APPLE_TEAM_ID }}')).toEqual([]);
  });

  test('the allow marker exempts its line only', () => {
    const text = `ssh 100.101.102.103 // ${ALLOW_MARKER}\nssh 100.101.102.104`;   // leak-scan:allow
    expect(scanText('f.txt', text).map(f => f.line)).toEqual([2]);
  });

  test('a private deny list matches exact strings, case-insensitively, without echoing them', () => {
    const found = scanText('f.txt', 'deploys to Secret-Cluster-7', ['secret-cluster-7']);
    expect(found).toEqual([{ file: 'f.txt', line: 1, rule: 'deny-list', what: 'a string from the private deny list', text: '(hidden)' }]);
  });
});

describe('leak-scan files', () => {
  let tmp;
  beforeEach(() => { tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'leak-scan-')); });
  afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));

  test('planning files are refused anywhere except docs/roadmap.md', () => {
    for (const f of ['RELEASE.md', 'docs/PRODUCT.md', 'MARKETING.md', 'TODO.md', 'TODO-later.md', 'ROADMAP.md']) {
      expect(planningFileFinding(f)).toMatchObject({ rule: 'planning-file' });
    }
    for (const f of ['docs/roadmap.md', 'README.md', 'CHANGELOG.md', 'docs/release-notes.md']) {
      expect(planningFileFinding(f)).toBeNull();
    }
  });

  test('scanFiles reads text files, skips binaries and vendored code', () => {
    fs.mkdirSync(path.join(tmp, 'renderer', 'vendor'), { recursive: true });
    fs.writeFileSync(path.join(tmp, 'a.md'), 'see box.tailabc.ts.net\n');   // leak-scan:allow
    fs.writeFileSync(path.join(tmp, 'renderer', 'vendor', 'lib.js'), 'box.tailabc.ts.net');   // leak-scan:allow
    fs.writeFileSync(path.join(tmp, 'img.bin'), Buffer.from([0, 1, 2, 0x62, 0x6f, 0x78]));
    fs.writeFileSync(path.join(tmp, 'RELEASE.md'), '# plan\n');
    const found = scanFiles(['a.md', 'renderer/vendor/lib.js', 'img.bin', 'RELEASE.md'], { cwd: tmp });
    expect(found.map(f => `${f.file}:${f.rule}`)).toEqual(['a.md:tailnet-host', 'RELEASE.md:planning-file']);
  });

  test('readDenyList ignores blank lines and comments', () => {
    const file = path.join(tmp, 'deny.txt');
    fs.writeFileSync(file, '# private strings\nalpha-secret\n\n  beta-host  \n');
    expect(readDenyList(file)).toEqual(['alpha-secret', 'beta-host']);
    expect(readDenyList(undefined)).toEqual([]);
  });

  test('this repo is clean', () => {
    const root = path.join(__dirname, '..');
    const { execFileSync } = require('child_process');
    const files = execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
    expect(scanFiles(files, { cwd: root })).toEqual([]);
  });
});
