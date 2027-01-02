'use strict';

// Help menu: the guide, troubleshooting and reporting a problem open in the
// system browser; About off macOS. Run: npm run test:ui

const { test, expect } = require('@playwright/test');
const { launchApp } = require('./helpers/app');

const REPO = 'https://github.com/teamaicoder/teamai-desktop';

test('Help opens the guide, troubleshooting and a new issue in the system browser', async () => {
  const { app } = await launchApp();
  try {
    await app.evaluate(({ shell }) => {
      global.__opened = [];
      shell.openExternal = async url => { global.__opened.push(url); };
    });
    const items = await app.evaluate(({ Menu }) => Menu.getApplicationMenu().items.find(i => i.role === 'help').submenu.items.map(i => i.label).filter(Boolean));
    expect(items.slice(0, 4)).toEqual(['Getting Started Guide', 'Troubleshooting', 'Report a Problem…', 'Check for New Versions']);
    if (process.platform !== 'darwin') expect(items).toContain('About TeamAICoder');

    for (const id of ['help-guide', 'help-troubleshooting', 'help-report']) {
      await app.evaluate(({ Menu }, i) => Menu.getApplicationMenu().getMenuItemById(i).click(), id);
    }
    expect(await app.evaluate(() => global.__opened)).toEqual([
      `${REPO}/blob/main/docs/getting-started.md`,
      `${REPO}/blob/main/docs/troubleshooting.md`,
      `${REPO}/issues/new`,
    ]);
  } finally {
    await app.close();
  }
});
