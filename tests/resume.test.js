'use strict';

// Per-terminal resume: each terminal's Claude Code conversation ID, where it
// comes from (Claude Code's own per-process record), how it's saved, and what
// each restored terminal runs.

const fs = require('fs');
const os = require('os');
const path = require('path');
const { claudeSessionOf, claudeConfigDir } = require('../main/handlers');
const { chatAgentCommand } = require('../main/chat-agent');
const { normalizeSession, serializeTab, claudeResumeCommands, claudeContinueKeys, applyPtyInfo } = require('../renderer/session');

const A = '11111111-2222-4333-8444-555555555555';
const B = 'aaaaaaaa-bbbb-4ccc-8ddd-eeeeeeeeeeee';

describe('claudeSessionOf', () => {
  let tmp, config, cwd;
  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-resume-'));
    config = path.join(tmp, 'claude-config');
    cwd = path.join(tmp, 'My Project');
    fs.mkdirSync(path.join(config, 'sessions'), { recursive: true });
    fs.mkdirSync(cwd);
  });
  afterEach(() => fs.rmSync(tmp, { recursive: true, force: true }));
  const record = (pid, rec) => fs.writeFileSync(path.join(config, 'sessions', `${pid}.json`), typeof rec === 'string' ? rec : JSON.stringify(rec));

  test('the session ID from the running process record, when its folder is the terminal\'s', () => {
    record(4242, { pid: 4242, sessionId: A.toUpperCase(), cwd, kind: 'interactive' });
    expect(claudeSessionOf(4242, cwd, config)).toBe(A);
  });

  test('the same folder reached through a link counts as the same', () => {
    fs.symlinkSync(cwd, path.join(tmp, 'link'));
    record(7, { sessionId: A, cwd: path.join(tmp, 'link') });
    expect(claudeSessionOf(7, cwd, config)).toBe(A);
  });

  test('nothing when the record is missing, for another folder, not a UUID, unreadable or too big', () => {
    expect(claudeSessionOf(1, cwd, config)).toBeNull();
    record(2, { sessionId: A, cwd: tmp });
    expect(claudeSessionOf(2, cwd, config)).toBeNull();
    record(3, { sessionId: '../../etc/passwd', cwd });
    expect(claudeSessionOf(3, cwd, config)).toBeNull();
    record(4, '{not json');
    expect(claudeSessionOf(4, cwd, config)).toBeNull();
    record(5, { sessionId: A });
    expect(claudeSessionOf(5, cwd, config)).toBeNull();
    record(6, JSON.stringify({ sessionId: A, cwd, pad: 'x'.repeat(300 * 1024) }));
    expect(claudeSessionOf(6, cwd, config)).toBeNull();
    expect(claudeSessionOf(0, cwd, config)).toBeNull();
    expect(claudeSessionOf(NaN, cwd, config)).toBeNull();
  });

  test('the config folder is $CLAUDE_CONFIG_DIR when set, else ~/.claude', () => {
    expect(claudeConfigDir({ CLAUDE_CONFIG_DIR: '/opt/claude' }, '/home/u')).toBe('/opt/claude');
    expect(claudeConfigDir({}, '/home/u')).toBe('/home/u/.claude');
    expect(claudeConfigDir({ CLAUDE_CONFIG_DIR: 'relative' }, '/home/u')).toBe('/home/u/.claude');
  });
});

describe('saved session: claudeSession', () => {
  const session = tabs => normalizeSession({ sections: { build: { tabs } } });

  test('kept with claude and a UUID; dropped otherwise', () => {
    const s = session([
      { type: 'terminal', cwd: '/p', claude: true, claudeSession: A },
      { type: 'terminal', cwd: '/p', claude: false, claudeSession: A },
      { type: 'split', cwd: '/p', claude: true, claudeSession: 'nope' },
    ]);
    expect(s.sections.build.tabs.map(t => t.claudeSession)).toEqual([A, undefined, undefined]);
  });

  test('a live tab started with an ID carries it', () => {
    expect(serializeTab({ type: 'terminal', cwd: '/p', claudeSession: A, ptyId: 3 })).toEqual({ type: 'terminal', cwd: '/p', claude: false, claudeSession: A, ptyId: 3 });
  });

  test('live terminal details update it, and a terminal no longer running claude forgets it', () => {
    const s = { sections: { build: { tabs: [
      { type: 'terminal', cwd: '/p', claude: false, ptyId: 1 },
      { type: 'terminal', cwd: '/p', claude: true, claudeSession: A, ptyId: 2 },
      { type: 'terminal', cwd: '/p', claude: true, claudeSession: A, ptyId: 3 },
    ] } } };
    applyPtyInfo(s, { 1: { cwd: '/p', claude: true, claudeSession: B }, 2: { cwd: '/p', claude: false }, 3: { cwd: '/p', claude: true } });
    expect(s.sections.build.tabs.map(t => t.claudeSession)).toEqual([B, undefined, A]);
  });

  test('the Issues chat open at quit is kept only when whole', () => {
    expect(normalizeSession({ issuesChat: { slug: 'alpha', app: 'web', claudeSession: A } }).issuesChat).toEqual({ slug: 'alpha', app: 'web', claudeSession: A });
    expect(normalizeSession({ issuesChat: { slug: 'alpha', app: 'web' } }).issuesChat).toBeNull();
    expect(normalizeSession(null).issuesChat).toBeNull();
  });
});

describe('claudeResumeCommands', () => {
  test('each terminal that knows its conversation resumes it, even two in one folder', () => {
    const s = normalizeSession({ sections: {
      build: { tabs: [
        { type: 'terminal', cwd: '/p', claude: true, claudeSession: A },
        { type: 'terminal', cwd: '/p', claude: true, claudeSession: B },
        { type: 'terminal', cwd: '/q', claude: true },
        { type: 'terminal', cwd: '/r', claude: true },
        { type: 'terminal', cwd: '/r', claude: true },
        { type: 'terminal', cwd: '/s', claude: false },
      ] },
      ideas: { tabs: [{ type: 'split', cwd: '/p', url: '', claude: true }] },
    } });
    expect(Object.fromEntries(claudeResumeCommands(s))).toEqual({
      'build:0': `claude --resume ${A}`,
      'build:1': `claude --resume ${B}`,
      'build:2': 'claude --continue',
      'ideas:0': 'claude --continue',   // the only one in /p without an ID
    });
    expect([...claudeContinueKeys(s)].sort()).toEqual(['build:2', 'ideas:0']);
  });
});

describe('chatAgentCommand: its conversation', () => {
  const files = { settingsFile: '/d/s.json', briefFile: '/d/b.txt' };
  test('a new chat starts under its ID; a restored one resumes it; anything else is left out', () => {
    expect(chatAgentCommand({ ...files, sessionId: A })).toMatch(new RegExp(`^claude --session-id ${A} `));
    expect(chatAgentCommand({ ...files, sessionId: A.toUpperCase(), resume: true })).toMatch(new RegExp(`^claude --resume ${A} `));
    expect(chatAgentCommand({ ...files, sessionId: "x'; rm" })).toMatch(/^claude --permission-mode/);
  });
});
