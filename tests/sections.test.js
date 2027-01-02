'use strict';

// Unit tests for renderer/sections.js: the seven sections and their intros.

const { SECTION_INFO, PHASES, sectionTitle, sectionIntro } = require('../renderer/sections');
const { SECTION_IDS } = require('../renderer/session');

describe('sections', () => {
  test('the seven phases, in the spec order', () => {
    expect(PHASES).toEqual(['ideas', 'plan', 'build', 'test', 'deploy', 'operate', 'promote']);
    expect(PHASES.map(id => SECTION_INFO[id].step)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  test('every section the session saves has an entry', () => {
    for (const id of SECTION_IDS) expect(SECTION_INFO[id]).toBeDefined();
  });

  test('every phase names its own view that is not built yet', () => {
    for (const id of PHASES) expect(sectionIntro(id).notBuilt).toMatch(/^Not built yet: .+\.$/);
  });

  test('sections outside the seven have no step and no not-built line', () => {
    for (const id of ['issues', 'design', 'workbench']) {
      expect(SECTION_INFO[id].step).toBeNull();
      expect(sectionIntro(id).notBuilt).toBeNull();
    }
    expect(SECTION_INFO.issues.kind).toBe('cross-cutting');
  });

  test('only Build carries the first-run hint: add a project, install Claude Code', () => {
    expect(sectionIntro('build').start).toMatch(/Add project folder.*run claude/);
    expect(sectionIntro('build').startLink).toEqual({ text: 'Install Claude Code', url: 'https://code.claude.com/docs/en/setup' });
    for (const id of Object.keys(SECTION_INFO).filter(id => id !== 'build')) expect(sectionIntro(id).start).toBeNull();
  });

  test('tooltips give the position among the seven', () => {
    expect(sectionTitle('build')).toBe('3 of 7 · Build: Run the agents building the project, and get them unstuck.');
    expect(sectionTitle('issues')).toBe("Issues: Each app's GitHub Project board, across every phase.");
    expect(sectionTitle('nope')).toBe('');
  });

  test('intro heading, and the terminal line only where there is one', () => {
    const plain = sectionIntro('ideas');
    expect(plain.heading).toBe('1. Ideas');
    expect(plain.now).not.toMatch(/terminal below/);
    expect(sectionIntro('ideas', { terminal: true }).now).toMatch(/terminal below/);
    expect(sectionIntro('design').heading).toBe('Design');
    expect(sectionIntro('nope')).toBeNull();
  });
});
