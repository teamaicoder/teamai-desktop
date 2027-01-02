'use strict';

// Unit tests for build/refresh-latest-yml.js: latest-mac.yml after the
// release workflow staples a ticket to each .dmg.

const { refreshLatestYml } = require('../build/refresh-latest-yml');

const YML = `version: 0.1.1
files:
  - url: TeamAICoder-0.1.1-mac-x64.zip
    sha512: zipX
    size: 10
  - url: TeamAICoder-0.1.1-mac-arm64.dmg
    sha512: oldDmg
    size: 20
path: TeamAICoder-0.1.1-mac-x64.zip
sha512: zipX
releaseDate: '2027-01-02T00:00:00.000Z'
`;

describe('refreshLatestYml', () => {
  const sums = {
    'TeamAICoder-0.1.1-mac-x64.zip': { sha512: 'zipX', size: 10 },
    'TeamAICoder-0.1.1-mac-arm64.dmg': { sha512: 'newDmg', size: 21 },
  };

  test('a stapled .dmg gets its new sha512 and size; the rest is unchanged', () => {
    const out = refreshLatestYml(YML, name => sums[name]);
    expect(out).toBe(YML.replace('sha512: oldDmg\n    size: 20', 'sha512: newDmg\n    size: 21'));
  });

  test('the top-level sha512 follows the file named by path:', () => {
    const out = refreshLatestYml(YML, name => ({ ...sums, 'TeamAICoder-0.1.1-mac-x64.zip': { sha512: 'zipY', size: 10 } })[name]);
    expect(out).toMatch(/^path: TeamAICoder-0\.1\.1-mac-x64\.zip\nsha512: zipY$/m);
    expect(out).toMatch(/- url: TeamAICoder-0\.1\.1-mac-x64\.zip\n {4}sha512: zipY\n {4}size: 10/);
  });
});
