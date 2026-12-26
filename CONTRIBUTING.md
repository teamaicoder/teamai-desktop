# Contributing

Thanks for your interest in TeamAICoder. Issues, ideas and pull requests are all welcome. By contributing, you agree that your contributions are licensed under the [MIT License](LICENSE).

## Development setup

Follow [Getting started](docs/getting-started.md), then use hot reload:

```bash
npm run dev
```

The architecture is described in the [README](README.md#architecture). In short: `main.js` and `main/handlers.js` run in Node, `preload.js` is the only bridge, and `renderer/` is plain HTML/CSS/JS with no framework and no bundler.

## Tests

```bash
npm test           # Jest unit tests for the main-process handlers
npm run test:ui    # Playwright tests against the real Electron app
npm run scan:leaks # the public-repo leak scan CI runs on every PR
```

New main-process logic goes in `main/handlers.js` with injected dependencies, so it can be tested without Electron. UI behaviour gets a Playwright test in `tests/ui/`.

## Pull requests

1. Branch from `main` (`fix/…`, `feat/…`, `docs/…`).
2. Keep each PR to one change, and describe what it does and how you tested it.
3. Make sure `npm test` passes.

## Keep it public-safe

This is a public repository. Before you push, check your diff for:

- secrets, API keys, tokens or `.env` files
- signing identities, Apple team IDs or certificates (signing is configured through [environment variables](docs/building-and-installing.md#optional-sign-and-notarise-with-your-own-apple-developer-id))
- local paths (`/Users/<you>/…`), internal hostnames, IP addresses or private repo names

Screenshots in docs and PRs should show a demo project, not real private work.

CI runs `npm run scan:leaks` (`scripts/leak-scan.js`) on every PR, and fails on tailnet hostnames and addresses, personal home-folder paths, AWS account IDs, Apple team IDs, access keys, tokens, private keys, and private planning files (`RELEASE.md`, `PRODUCT.md`, `MARKETING.md`, `TODO*.md`, `ROADMAP*.md`; `docs/roadmap.md` is public). It checks patterns, not real values. To also check exact strings you don't want published (private repo or host names, account numbers), keep them in a file outside the repo, one per line, and run `LEAK_SCAN_DENY_FILE=~/path/to/list.txt npm run scan:leaks`. A test line that has to contain a match can end with `leak-scan:allow`.
