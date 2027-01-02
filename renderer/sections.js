'use strict';

// What each top-level section is for, and what it can do today. Shared by the
// renderer (a plain <script>, exposed as window.TacSections) and the unit tests
// (require()).
//
// The seven sections, in order, are the project's phases. Issue Tracking runs
// across them. Design and Workbench are extra tabs outside the seven.
// `start` (Build only) is the first-run hint: open a project, run claude.
// `notBuilt` names the section's own view that isn't built yet. Until it is,
// the section shows this text when nothing is open, not a mock-up.
(function (root) {
  // How the phases whose own view isn't built yet appear in the top bar:
  // 'dimmed' keeps them in place, dimmed, with an "Early" note;
  // 'coming-soon' gathers them under one "Coming soon" entry.
  const EARLY_SECTIONS = 'dimmed';

  const SECTION_INFO = {
    ideas: {
      step: 1, label: 'Ideas', kind: 'phase',
      purpose: 'Capture raw ideas and research, and group them into workstreams.',
      notBuilt: 'the ideas inbox and a research agent',
    },
    plan: {
      step: 2, label: 'Plan & Track', kind: 'phase', today: 'this folder, a terminal and a status board',
      purpose: 'Write an idea up as a feature that can be tested, and coordinate work across repos.',
      notBuilt: 'the feature editor',
    },
    build: {
      step: 3, label: 'Build', kind: 'phase',
      purpose: 'Run the agents building the project, and get them unstuck.',
      notBuilt: 'an overview of every running agent',
      start: 'New here? Choose Projects ▸ Add project folder to open your repo, then + ▸ New Terminal and run claude. ' +
        'No Claude Code yet?',
      startLink: { text: 'Install Claude Code', url: 'https://code.claude.com/docs/en/setup' },
    },
    test: {
      step: 4, label: 'Test', kind: 'phase',
      purpose: 'Test status across every part of the project: last run, failures and coverage.',
      notBuilt: 'the test matrix from CI',
    },
    deploy: {
      step: 5, label: 'Deploy', kind: 'phase',
      purpose: "What's deployed where, at which version, and where its settings live.",
      notBuilt: 'the environment and version matrix',
    },
    operate: {
      step: 6, label: 'Operate', kind: 'phase',
      purpose: 'Watch the ops dashboards, and diagnose problems with an agent.',
      notBuilt: 'the diagnostic agent',
    },
    promote: {
      step: 7, label: 'Promote', kind: 'phase',
      purpose: 'Take a release to market: launch copy, channels and analytics.',
      notBuilt: 'the launch board and a marketing agent',
    },
    issues: {
      step: null, label: 'Issues', kind: 'cross-cutting',
      purpose: "Each app's GitHub Project board, across every phase.",
      notBuilt: null,
    },
    design: {
      step: null, label: 'Design', kind: 'extra',
      purpose: 'Mockups and diagrams for the project.',
      notBuilt: null,
    },
    workbench: {
      step: null, label: 'Workbench', kind: 'extra',
      purpose: 'The Workbench dashboard.',
      notBuilt: null,
    },
  };

  // The seven phases, in order
  const PHASES = Object.keys(SECTION_INFO)
    .filter(id => SECTION_INFO[id].kind === 'phase')
    .sort((a, b) => SECTION_INFO[a].step - SECTION_INFO[b].step);

  // The nav tab's tooltip: "3 of 7 · Build: Run the agents…"
  function sectionTitle(id) {
    const info = SECTION_INFO[id];
    if (!info) return '';
    const where = info.step ? `${info.step} of ${PHASES.length} · ` : '';
    return `${where}${info.label}: ${info.purpose}`;
  }

  // Early: a phase that works as a folder and terminal while its own view
  // isn't built yet. Build is the finished core, so it never is.
  function isEarly(id) {
    const info = SECTION_INFO[id];
    return !!info && info.kind === 'phase' && !!info.notBuilt && id !== 'build';
  }
  const EARLY_IDS = () => PHASES.filter(isEarly);

  // The top bar for a style: the early sections shown dimmed in place, or
  // hidden behind one "Coming soon" entry. → { dimmed: [ids], soon: [ids] }
  function earlyLayout(style = EARLY_SECTIONS) {
    return style === 'coming-soon' ? { dimmed: [], soon: EARLY_IDS() } : { dimmed: EARLY_IDS(), soon: [] };
  }

  // The text a section shows when nothing is open in it.
  // terminal: the section has a terminal panel below its tabs.
  function sectionIntro(id, { terminal = false } = {}) {
    const info = SECTION_INFO[id];
    if (!info) return null;
    const now = ['Open a file from the sidebar, or use + to add a terminal or browser tab.'];
    if (terminal) now.push("The terminal below opens in this section's folder.");
    return {
      heading: info.step ? `${info.step}. ${info.label}` : info.label,
      purpose: info.purpose,
      now: now.join(' '),
      early: isEarly(id) ? `Works today as ${info.today || 'this folder plus a terminal'}. Coming next: ${info.notBuilt}.` : null,
      notBuilt: info.notBuilt && !isEarly(id) ? `Coming next: ${info.notBuilt}.` : null,
      start: info.start || null,
      startLink: info.startLink || null,
    };
  }

  const api = { SECTION_INFO, PHASES, EARLY_SECTIONS, sectionTitle, sectionIntro, isEarly, earlyLayout };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TacSections = api;
})(typeof window !== 'undefined' ? window : globalThis);
