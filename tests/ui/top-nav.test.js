'use strict';

// UI tests for the top-level navigation tabs (the seven sections, Design, Issues) and
// each section's intro when nothing is open in it.
// Run: npm run test:ui

const { test, expect } = require('@playwright/test');
const { launchApp } = require('./helpers/app');

test.describe('top-level navigation', () => {
  let app, win;

  test.beforeEach(async () => {
    ({ app, win } = await launchApp());
  });

  test.afterEach(async () => {
    await app.close();
  });

  test('all nav tabs are visible', async () => {
    // The Workbench tab stays hidden until its URL is set (see workbench.test.js)
    const tabs = win.locator('.nav-tab:not([hidden])');
    await expect(tabs).toHaveCount(9);
    for (const label of ['Ideas', 'Design', 'Plan & Track', 'Build', 'Test', 'Deploy', 'Operate', 'Promote', 'Issues']) {
      await expect(win.locator(`.nav-tab:has-text("${label}")`)).toBeVisible();
    }
  });

  test('Build is the active tab on startup', async () => {
    const buildTab = win.locator('.nav-tab[data-section="build"]');
    await expect(buildTab).toHaveClass(/active/);
  });

  test('Build section pane is visible on startup', async () => {
    const buildPane = win.locator('#section-build');
    await expect(buildPane).toHaveClass(/active/);
  });

  test('clicking Ideas tab activates it and hides Build', async () => {
    const ideasTab = win.locator('.nav-tab[data-section="ideas"]');
    await ideasTab.click();

    await expect(ideasTab).toHaveClass(/active/);
    await expect(win.locator('.nav-tab[data-section="build"]')).not.toHaveClass(/active/);

    await expect(win.locator('#section-ideas')).toHaveClass(/active/);
    await expect(win.locator('#section-build')).not.toHaveClass(/active/);
  });

  test('switching tabs does not produce JS errors', async () => {
    const errors = [];
    win.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });

    const sections = ['ideas', 'design', 'plan', 'build', 'test', 'deploy', 'operate', 'promote', 'issues'];
    for (const section of sections) {
      await win.locator(`.nav-tab[data-section="${section}"]`).click();
      await win.waitForTimeout(100);
    }

    const appErrors = errors.filter(m => !m.includes('[app] git:branch'));
    expect(appErrors).toHaveLength(0);
  });

  test('navigating away from Build and back restores Build pane', async () => {
    await win.locator('.nav-tab[data-section="ideas"]').click();
    await expect(win.locator('#section-ideas')).toHaveClass(/active/);

    await win.locator('.nav-tab[data-section="build"]').click();
    await expect(win.locator('#section-build')).toHaveClass(/active/);
    await expect(win.locator('#section-ideas')).not.toHaveClass(/active/);
  });

  test('non-Build sections render a sidebar on first visit', async () => {
    await win.locator('.nav-tab[data-section="ideas"]').click();

    // FileBrowserSection initialises the pane with a sidebar on first visit
    const sidebar = win.locator('#section-ideas .fbs-sidebar');
    await expect(sidebar).toBeVisible({ timeout: 3000 });
  });

  test('nav tabs explain each section, with Issues set apart', async () => {
    await expect(win.locator('.nav-tab[data-section="build"]'))
      .toHaveAttribute('title', '3 of 7 · Build: Run the agents building the project, and get them unstuck.');
    await expect(win.locator('.nav-tab[data-section="promote"]')).toHaveAttribute('title', /^7 of 7 · Promote: /);
    await expect(win.locator('.nav-tab[data-section="design"]')).toHaveAttribute('title', /^Design: /);
    // The divider sits between the seven sections and Issues
    const next = await win.locator('.nav-divider').evaluate(el => el.nextElementSibling.dataset.section);
    expect(next).toBe('issues');
  });

  test('Build shows its intro until a file is opened', async () => {
    const intro = win.locator('#empty-state');
    await expect(intro.locator('.section-intro-heading')).toHaveText('3. Build');
    await expect(intro.locator('.section-intro-not-built')).toHaveText('Coming next: an overview of every running agent.');
    await expect(intro.locator('.section-intro-early')).toHaveCount(0);
    await expect(intro.locator('.section-intro-start')).toContainText('Projects ▸ Add project folder');
    await expect(intro.locator('.section-intro-start a')).toHaveAttribute('href', 'https://code.claude.com/docs/en/setup');
  });

  test('the install link in Build opens in the system browser, and the app stays put', async () => {
    await app.evaluate(({ shell }) => {
      global.__opened = [];
      shell.openExternal = async url => { global.__opened.push(url); };
    });
    // A DOM click: Playwright's click() would wait for a navigation that main cancels
    await win.locator('#empty-state .section-intro-start a').evaluate(a => a.click());
    await expect.poll(() => app.evaluate(() => global.__opened)).toEqual(['https://code.claude.com/docs/en/setup']);
    // Read the page through Electron: after a cancelled navigation Playwright's
    // page handle no longer sees the document, though the window still shows it
    const page = await app.evaluate(({ BrowserWindow }) => {
      const wc = BrowserWindow.getAllWindows()[0].webContents;
      return wc.executeJavaScript("[location.pathname, document.querySelector('#empty-state .section-intro-heading').textContent]");
    });
    expect(page[0]).toMatch(/renderer\/index\.html$/);
    expect(page[1]).toBe('3. Build');
  });

  test('each section shows a plain intro, not a mock-up, when nothing is open', async () => {
    const expected = {
      ideas: ['1. Ideas', 'Early Works today as this folder plus a terminal. Coming next: the ideas inbox and a research agent.'],
      plan: ['2. Plan & Track', 'Early Works today as this folder, a terminal and a status board. Coming next: the feature editor.'],
      test: ['4. Test', 'Early Works today as this folder plus a terminal. Coming next: the test matrix from CI.'],
      deploy: ['5. Deploy', 'Early Works today as this folder plus a terminal. Coming next: the environment and version matrix.'],
      operate: ['6. Operate', 'Early Works today as this folder plus a terminal. Coming next: the diagnostic agent.'],
      promote: ['7. Promote', 'Early Works today as this folder plus a terminal. Coming next: the launch board and a marketing agent.'],
    };
    for (const [id, [heading, early]] of Object.entries(expected)) {
      // Dimmed in the top bar until chosen
      await expect(win.locator(`.nav-tab[data-section="${id}"]`)).toHaveClass(/\bearly\b/);
      await win.locator(`.nav-tab[data-section="${id}"]`).click();
      const intro = win.locator(`#section-${id} .fbs-empty-state`);
      await expect(intro).toBeVisible({ timeout: 3000 });
      await expect(intro.locator('.section-intro-heading')).toHaveText(heading);
      await expect(intro.locator('.section-intro-now')).toContainText('terminal below');
      await expect(intro.locator('.section-intro-early')).toHaveText(early);
      await expect(intro.locator('.section-intro-early .early-badge')).toHaveText('Early');
      // Text only: no images or controls standing in for the unbuilt view
      await expect(intro.locator('img, svg, canvas, button, input, table')).toHaveCount(0);
    }
    await win.locator('.nav-tab[data-section="design"]').click();
    const design = win.locator('#section-design .fbs-empty-state');
    await expect(design.locator('.section-intro-heading')).toHaveText('Design');
    await expect(design.locator('.section-intro-not-built')).toHaveCount(0);
  });

  test('adding a tab hides a section intro, and closing it brings it back', async () => {
    await win.locator('.nav-tab[data-section="ideas"]').click();
    const intro = win.locator('#section-ideas .fbs-empty-state');
    await expect(intro).toBeVisible({ timeout: 3000 });
    const bar = win.locator('#section-ideas .fbs-tab-bar');
    await bar.locator('.tab-add-btn').click();
    await win.locator('.tab-add-menu:visible button:has-text("New Browser")').click();
    await expect(intro).toBeHidden({ timeout: 3000 });
    await bar.locator('.tab-chip .tab-close').first().click();
    await expect(intro).toBeVisible({ timeout: 3000 });
  });
});
