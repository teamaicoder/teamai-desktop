'use strict';

// UI tests for projects: import from a portfolio folder, the project switcher,
// and choosing a project (Build sidebar repos, sections pointed at its folder).
// Run: npm run test:ui

const fs = require('fs');
const os = require('os');
const path = require('path');
const { test, expect } = require('@playwright/test');
const { launchApp } = require('./helpers/app');

// A portfolio of two made-up projects and a workspace holding some of their repos
function makeFixture() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tac-projects-'));
  const portfolio = path.join(tmp, 'specs', 'portfolio');
  const workspace = path.join(tmp, 'workspace');
  fs.mkdirSync(portfolio, { recursive: true });

  const project = (slug, lines) =>
    fs.writeFileSync(path.join(portfolio, `${slug}.md`), `---\n${lines.join('\n')}\n---\n`);
  project('alpha', [
    'slug: alpha', 'title: Alpha App', 'phase: build', 'health: green',
    'repos:', '  - github.com/example-org/alpha-app  # PUBLIC', '  - github.com/example-org/alpha-docs',
  ]);
  project('beta', [
    'slug: beta', 'title: Beta Tools', 'phase: plan', 'health: amber',
    'repos:', '  - github.com/example-org/beta-cli',
  ]);
  fs.writeFileSync(path.join(portfolio, 'README.md'), '# Portfolio\n');

  const checkout = (dir, repo) => {
    fs.mkdirSync(path.join(dir, '.git'), { recursive: true });
    fs.writeFileSync(path.join(dir, '.git', 'config'), `[remote "origin"]\n\turl = git@github.com:${repo}.git\n`);
    fs.writeFileSync(path.join(dir, 'README.md'), `# ${repo}\n`);
  };
  checkout(path.join(workspace, 'alpha', 'alpha-app'), 'example-org/alpha-app');
  checkout(path.join(workspace, 'beta', 'beta-cli'), 'example-org/beta-cli');

  return { tmp, specs: path.join(tmp, 'specs'), workspace, cleanup: () => fs.rmSync(tmp, { recursive: true, force: true }) };
}

async function importFixture(win, fx) {
  await win.evaluate(([p, w]) => window._testImportProjects(p, w), [fx.specs, fx.workspace]);
}

test.describe('Projects', () => {
  let fx;
  test.beforeEach(() => { fx = makeFixture(); });
  test.afterEach(() => fx.cleanup());

  test('with no projects, the switcher offers Add project folder first, in plain words', async () => {
    const { app, win } = await launchApp();
    try {
      await win.locator('#project-switcher').click();
      const actions = win.locator('#project-menu .project-menu-item.action');
      await expect(actions).toHaveText(['Add project folder…', 'Import projects from Markdown files…']);
      await expect(win.locator('#project-menu')).not.toContainText('Portfolio');
    } finally {
      await app.close();
    }
  });

  test('importing a portfolio lists its projects in the switcher', async () => {
    const { app, win } = await launchApp();
    try {
      await expect(win.locator('#project-switcher')).toContainText('Projects');
      await importFixture(win, fx);
      await expect(win.locator('#project-switcher')).toContainText('Choose project');

      await win.locator('#project-switcher').click();
      const items = win.locator('#project-menu .project-menu-item[data-slug]');
      await expect(items).toHaveCount(2);
      await expect(items.nth(0)).toContainText('Alpha App');
      await expect(items.nth(0).locator('.project-health.green')).toHaveCount(1);
      await expect(items.nth(0).locator('.project-phase')).toHaveText('build');
      await expect(items.nth(1)).toContainText('Beta Tools');
      await expect(win.locator('#project-menu')).toContainText('Re-import projects');

      await win.keyboard.press('Escape');
      await expect(win.locator('#project-menu')).toHaveCount(0);
    } finally {
      await app.close();
    }
  });

  test('importing a folder with no project files keeps the projects; a folder can be added as a project', async () => {
    const { app, win } = await launchApp();
    try {
      await importFixture(win, fx);
      const solo = path.join(fx.workspace, 'solo');
      fs.mkdirSync(solo, { recursive: true });
      fs.writeFileSync(path.join(solo, 'RELEASE.md'), '---\nproject: Solo Project\nphase: build\nhealth: amber\n---\n');
      await win.evaluate(([p, w]) => window._testImportProjects(p, w), [solo, fx.workspace]);

      await win.locator('#project-switcher').click();
      await expect(win.locator('#project-menu .project-menu-item[data-slug]')).toHaveCount(2);
      await win.keyboard.press('Escape');

      // Its title comes from RELEASE.md; the folder name shows beside it
      await win.evaluate(dir => window._testAddProjectFolder(dir), solo);
      await expect(win.locator('#project-switcher')).toContainText('Solo Project · solo');
      await expect(win.locator('#project-switcher .project-alt-name')).toHaveText(' · solo');
      await expect(win.locator('#project-note')).toHaveText('Added Solo Project (solo)');
      await win.locator('#project-switcher').click();
      const items = win.locator('#project-menu .project-menu-item[data-slug]');
      await expect(items).toHaveCount(3);
      await expect(items.nth(2)).toContainText('Solo Project · solo');
      await expect(items.nth(2).locator('.project-alt-name')).toHaveText(' · solo');
      // Portfolio projects show a differing folder name too
      await expect(items.nth(1).locator('.project-alt-name')).toHaveText(' · beta');
      await win.keyboard.press('Escape');

      // Adding the same folder again updates it
      await win.evaluate(dir => window._testAddProjectFolder(dir), solo);
      await expect(win.locator('#project-note')).toHaveText('Updated Solo Project (solo)');
      const same = path.join(fx.workspace, 'gamma');
      fs.mkdirSync(same, { recursive: true });
      await win.evaluate(dir => window._testAddProjectFolder(dir), same);
      await expect(win.locator('#project-note')).toHaveText('Added gamma');
      // A title that matches its folder name has no secondary text
      await expect(win.locator('#project-switcher .project-alt-name')).toHaveCount(0);

      // Re-import keeps the folder projects
      await win.evaluate(([p, w]) => window._testImportProjects(p, w), [fx.specs, fx.workspace]);
      await win.locator('#project-switcher').click();
      await expect(win.locator('#project-menu .project-menu-item[data-slug]')).toHaveCount(4);
    } finally {
      await app.close();
    }
  });

  test('choosing a project opens its folder and lists its repos', async () => {
    const { app, win } = await launchApp();
    try {
      await importFixture(win, fx);
      await win.locator('#project-switcher').click();
      await win.locator('#project-menu .project-menu-item[data-slug="alpha"]').click();

      await expect(win.locator('#project-switcher')).toContainText('Alpha App');
      await expect(win.locator('#sidebar-header .sidebar-header-name')).toHaveText('alpha');

      const repos = win.locator('#starred-section .project-repo');
      await expect(repos).toHaveCount(3);   // project folder, alpha-app, alpha-docs
      await expect(repos.nth(1)).toContainText('alpha-app');
      await expect(repos.nth(2)).toContainText('alpha-docs');
      await expect(repos.nth(2)).toHaveClass(/missing/);
      await expect(repos.nth(2)).toHaveAttribute('title', /example-org\/alpha-docs/);

      // A repo row opens the checkout
      await repos.nth(1).click();
      await expect(win.locator('#sidebar-header .sidebar-header-name')).toHaveText('alpha-app');
      await expect(win.locator('#file-list')).toContainText('README.md');

      // Sections open at the project's folder
      await win.locator('.nav-tab[data-section="ideas"]').click();
      await expect(win.locator('#section-ideas .fbs-sidebar-header .sidebar-header-name')).toHaveText('alpha');

      // Switching project moves an already-open section too
      await win.locator('#project-switcher').click();
      await win.locator('#project-menu .project-menu-item[data-slug="beta"]').click();
      await expect(win.locator('#section-ideas .fbs-sidebar-header .sidebar-header-name')).toHaveText('beta');
    } finally {
      await app.close();
    }
  });

  async function chooseAlpha(win) {
    await importFixture(win, fx);
    await win.locator('#project-switcher').click();
    await win.locator('#project-menu .project-menu-item[data-slug="alpha"]').click();
    await expect(win.locator('#project-switcher')).toContainText('Alpha App');
  }

  test('apps from teamaicoder.json: a monorepo slice and a whole repo in one app, a missing folder greyed', async () => {
    const alpha = path.join(fx.workspace, 'alpha');
    fs.mkdirSync(path.join(alpha, 'mono', 'packages', 'site'), { recursive: true });
    fs.writeFileSync(path.join(alpha, 'mono', 'packages', 'site', 'index.html'), '<p>site</p>\n');
    fs.writeFileSync(path.join(alpha, 'teamaicoder.json'), JSON.stringify({ apps: [
      { name: 'Website', paths: ['mono/packages/site', 'alpha-app'] },
      { name: 'Docs', paths: ['docs-site'] },
    ] }));
    const { app, win } = await launchApp();
    try {
      await chooseAlpha(win);
      const sec = win.locator('#starred-section');
      await expect(sec.locator('.project-app-heading')).toHaveText(['Website']);
      const website = sec.locator('.project-repo[data-app="Website"]');
      await expect(website).toHaveCount(2);
      await expect(website.nth(0)).toContainText('mono/packages/site');
      await expect(website.nth(0)).toHaveClass(/nested/);
      await expect(website.nth(1)).toContainText('alpha-app');
      const docs = sec.locator('.project-repo[data-app="Docs"]');
      await expect(docs).toHaveText('Docs');
      await expect(docs).toHaveClass(/missing/);
      await expect(docs).toHaveAttribute('title', 'Folder not found: docs-site');
      // Repos are no longer listed on their own: the apps say what's in the project
      await expect(sec.locator('.project-repo', { hasText: 'alpha-docs' })).toHaveCount(0);

      // A path row opens that folder
      await website.nth(0).click();
      await expect(win.locator('#sidebar-header .sidebar-header-name')).toHaveText('site');
      await expect(win.locator('#file-list')).toContainText('index.html');

      // The menu offers to edit the file, which opens it in Build
      await win.locator('#project-switcher').click();
      await win.locator('#project-menu .project-menu-item.action', { hasText: 'Edit apps' }).click();
      await expect(win.locator('#tab-bar .tab-chip').filter({ hasText: 'teamaicoder.json' })).toHaveClass(/active/);
    } finally {
      await app.close();
    }
  });

  test('Define apps creates teamaicoder.json from the repos, and edits to it show straight away', async () => {
    const file = path.join(fx.workspace, 'alpha', 'teamaicoder.json');
    const { app, win } = await launchApp();
    try {
      await chooseAlpha(win);
      await win.locator('#project-switcher').click();
      await win.locator('#project-menu .project-menu-item.action', { hasText: 'Define apps' }).click();
      await expect(win.locator('#project-note')).toContainText('Created teamaicoder.json');
      await expect(win.locator('#tab-bar .tab-chip').filter({ hasText: 'teamaicoder.json' })).toHaveClass(/active/);
      expect(JSON.parse(fs.readFileSync(file, 'utf8'))).toEqual({ apps: [{ name: 'alpha-app', paths: ['alpha-app'] }] });

      // Repos with no checkout aren't in the file, so they no longer show
      const sec = win.locator('#starred-section');
      await expect(sec.locator('.project-repo')).toHaveCount(2);   // project folder, alpha-app

      // Edited outside the app: the sidebar follows
      fs.writeFileSync(file, JSON.stringify({ apps: [{ name: 'Everything', paths: ['.', 'alpha-app'] }] }));
      await expect(sec.locator('.project-app-heading')).toHaveText(['Everything']);
      await expect(sec.locator('.project-repo[data-app="Everything"]')).toHaveCount(2);

      // A broken file shows why, and falls back to one app per repo
      fs.writeFileSync(file, '{"apps": [');
      await expect(sec.locator('.project-apps-error')).toContainText('not valid JSON');
      await expect(sec.locator('.project-repo')).toHaveCount(3);
      await expect(sec.locator('.project-app-heading')).toHaveCount(0);

      // It's never overwritten: the menu now offers to edit it instead
      await win.locator('#project-switcher').click();
      await expect(win.locator('#project-menu .project-menu-item.action', { hasText: 'Define apps' })).toHaveCount(0);
      await expect(win.locator('#project-menu .project-menu-item.action', { hasText: 'Edit apps' })).toHaveCount(1);
    } finally {
      await app.close();
    }
  });

  test('each section opens at its conventional folder in the project, with the project folder above it', async () => {
    const alpha = path.join(fx.workspace, 'alpha');
    for (const d of ['research', 'specs', 'marketing']) {
      fs.mkdirSync(path.join(alpha, d));
      fs.writeFileSync(path.join(alpha, d, `${d}-notes.md`), `# ${d}\n`);
    }
    const { app, win } = await launchApp();
    try {
      // Ideas is opened before the project is chosen, Promote only after
      await win.locator('.nav-tab[data-section="ideas"]').click();
      await chooseAlpha(win);
      const header = id => win.locator(`#section-${id} .fbs-sidebar-header .sidebar-header-name`);
      await win.locator('.nav-tab[data-section="ideas"]').click();
      await expect(header('ideas')).toHaveText('research');
      await expect(win.locator('#section-ideas')).toContainText('research-notes.md');
      await win.locator('.nav-tab[data-section="plan"]').click();
      await expect(header('plan')).toHaveText('specs');
      await win.locator('.nav-tab[data-section="promote"]').click();
      await expect(header('promote')).toHaveText('marketing');
      await expect(win.locator('#section-promote')).toContainText('marketing-notes.md');
      // No conventional folder: the project folder itself
      await win.locator('.nav-tab[data-section="deploy"]').click();
      await expect(header('deploy')).toHaveText('alpha');
    } finally {
      await app.close();
    }
  });

  test('Projects → Re-import picks up portfolio changes', async () => {
    const { app, win } = await launchApp();
    try {
      await importFixture(win, fx);
      fs.writeFileSync(path.join(fx.specs, 'portfolio', 'gamma.md'), '---\nslug: gamma\ntitle: Gamma\nrepos:\n  - example-org/gamma\n---\n');
      await app.evaluate(({ Menu }) => Menu.getApplicationMenu().getMenuItemById('projects-reimport').click());
      await win.locator('#project-switcher').click();
      await expect(win.locator('#project-menu .project-menu-item[data-slug]')).toHaveCount(3);
      // No local folder for gamma, so it can't be chosen
      await expect(win.locator('#project-menu .project-menu-item[data-slug="gamma"]')).toBeDisabled();
    } finally {
      await app.close();
    }
  });

  test('the active project and its import survive a restart', async () => {
    const first = await launchApp();
    await importFixture(first.win, fx);
    await first.win.locator('#project-switcher').click();
    await first.win.locator('#project-menu .project-menu-item[data-slug="beta"]').click();
    await expect(first.win.locator('#project-switcher')).toContainText('Beta Tools');
    await first.app.close();

    const { app, win } = await launchApp({ userData: first.userData });
    try {
      await expect(win.locator('#project-switcher')).toContainText('Beta Tools');
      await expect(win.locator('#sidebar-header .sidebar-header-name')).toHaveText('beta');
      await expect(win.locator('#starred-section .project-repo')).toHaveCount(2);
    } finally {
      await app.close();
    }
  });
});
