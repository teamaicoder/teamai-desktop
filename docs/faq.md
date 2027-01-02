# Questions people ask first

## Do I need Claude Code, and what does it cost?

No, but it's what the app is built around. TeamAICoder is free and MIT licensed. It doesn't include any AI: it runs
the agent you already use (`claude`, `codex`, or any command-line tool) in a terminal tab. Claude Code runs under
your own Claude account (a subscription or an API key), and that account pays for its use. TeamAICoder holds no AI
keys and makes no AI calls of its own. Without an agent, the app still works as a project workspace: files,
terminals, previews and browser tabs.

## Does TeamAICoder send my code or anything about me anywhere?

No. There's no account, no telemetry and no update check in v0.1.1. The app only goes on the network for the pages
you open in its browser tabs. Your coding agent talks to its own service as it would in any terminal. Browser-tab
sign-ins are kept in the app's own profile on your Mac; **View ▸ Clear Browser Data…** (from v0.1.3) or deleting the
profile folder (below) removes them.

## Is it safe to open a repo I don't trust?

Opening a folder doesn't run anything in it. Markdown and HTML files are previewed without running their scripts,
and a previewed page can't reach the rest of the app or other files. What can run code is what you start yourself:
a command you type in a terminal, or an agent you run there, which can do whatever it could in any terminal. Treat
an untrusted repo's scripts and instructions (a README telling your agent what to do, for example) as you would
anywhere else.

## Does it work on Windows or Linux?

v0.1.1 is for macOS 12 or later, on Apple silicon or Intel. A Linux build (a `.deb` for Ubuntu and Debian) is
planned for the next release. Windows is planned; watch
[releases](https://github.com/teamaicoder/teamai-desktop/releases) to hear when it's out. You can run it from source
on Linux today; see [Building and installing](building-and-installing.md).

## How do I remove it, or start again from scratch?

Quit the app and drag TeamAICoder from Applications to the Bin. Its settings, open tabs and browser sign-ins live in
`~/Library/Application Support/TeamAICoder`; delete that folder too to remove everything, or only
`teamaicoder-preferences.json` in it to start again with your browser sign-ins kept. Your projects' own files are
never stored there, so nothing in your repos is touched.
