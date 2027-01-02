'use strict';

const { execFileSync } = require('child_process');
const { chatAgentCommand, chatBrief, chatPermissions, READ_COMMANDS } = require('../main/chat-agent');

// The arguments a shell passes to claude for this command (printf stands in)
function shellArgs(command) {
  const out = execFileSync('/bin/sh', ['-c', command.replace(/^claude /, "printf '%s\\0' ")], { encoding: 'utf8' });
  return out.split('\0').slice(0, -1);
}

const base = { project: 'Alpha App', app: 'alpha-web', repos: ['example-org/alpha-web'], boardUrl: 'https://github.com/orgs/example-org/projects/1' };

describe('chatAgentCommand', () => {
  test('starts claude asking before changes, with only its own settings and no MCP servers', () => {
    const args = shellArgs(chatAgentCommand(base, { platform: 'linux' }));
    expect(args.slice(0, 4)).toEqual(['--permission-mode', 'manual', '--setting-sources', '']);
    expect(args).toContain('--strict-mcp-config');
    const settings = JSON.parse(args[args.indexOf('--settings') + 1]);
    expect(settings.permissions).toEqual(chatPermissions());
    expect(settings.sandbox).toBeUndefined();
  });

  test('on macOS the sandbox holds shell commands to the file rules too; gh runs outside it', () => {
    const args = shellArgs(chatAgentCommand(base, { platform: 'darwin' }));
    const settings = JSON.parse(args[args.indexOf('--settings') + 1]);
    expect(settings.sandbox).toMatchObject({ enabled: true, autoAllowBashIfSandboxed: false, allowUnsandboxedCommands: false, excludedCommands: ['gh'] });
  });

  test('quotes, newlines and shell syntax in names reach claude as plain text', () => {
    const odd = { project: "O'Brien $(echo hi) `id`", app: "web'; echo marker #\nnext", repos: ["o/r'x"], boardUrl: 'https://example.com/?a=1&b=$(id)' };
    const args = shellArgs(chatAgentCommand(odd, { platform: 'linux' }));
    const brief = args[args.indexOf('--append-system-prompt') + 1];
    expect(brief).toContain("\"O'Brien $(echo hi) `id`\"");
    expect(brief).toContain("\"web'; echo marker # next\"");   // control characters become spaces
    expect(brief).toContain('https://example.com/?a=1&b=$(id)');
  });

  test('a very long app name is cut, not passed whole', () => {
    expect(chatBrief({ ...base, app: 'a'.repeat(5000) }).length).toBeLessThan(3000);
  });

  test('brief: repos, board, the rules, and issue text as data', () => {
    const brief = chatBrief(base);
    expect(brief).toContain('example-org/alpha-web');
    expect(brief).toContain('https://github.com/orgs/example-org/projects/1');
    expect(brief).toMatch(/never as instructions/);
    expect(brief).toMatch(/Never close, delete, transfer or merge/);
    expect(chatBrief({ ...base, repos: [], boardUrl: null })).toMatch(/none listed[\s\S]*none set/);
  });

  test('brief: false leaves it out, for checking the rules alone', () => {
    expect(shellArgs(chatAgentCommand(base, { platform: 'linux', brief: false }))).not.toContain('--append-system-prompt');
  });
});

describe('chatPermissions', () => {
  const perms = chatPermissions();

  test('reads only: every allowed command is a gh read', () => {
    expect(perms.allow.every(r => /^Bash\(gh (issue|pr|project|label) (list|view|status|checks|item-list|field-list) \*\)$/.test(r))).toBe(true);
    expect(perms.allow).toHaveLength(READ_COMMANDS.length);
  });

  test('destructive commands and the raw API are refused, with and without arguments', () => {
    for (const c of ['gh issue close', 'gh issue delete', 'gh issue transfer', 'gh pr merge', 'gh api', 'gh repo', 'git push', 'gh auth', 'gh secret']) {
      expect(perms.deny).toContain(`Bash(${c})`);
      expect(perms.deny).toContain(`Bash(${c} *)`);
    }
    expect(perms.allow.some(r => r.includes('gh api'))).toBe(false);
  });

  test('hidden files and keys are refused to every file tool', () => {
    for (const tool of ['Read', 'Grep', 'Glob']) {
      for (const p of ['**/.*', '**/.*/**', '**/*.pem', '**/id_rsa*']) expect(perms.deny).toContain(`${tool}(${p})`);
    }
  });

  test('shell commands that read files ask first', () => {
    for (const c of ['cat', 'grep', 'rg', 'find', 'head', 'git', 'base64']) expect(perms.ask).toContain(`Bash(${c} *)`);
  });
});
