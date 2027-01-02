# Questions people ask first

## Do I need Claude Code, and what does it cost?

No, but it's what the app is built around. TeamAICoder is free and MIT licensed. It doesn't include any AI: it runs
the agent you already use (`claude`, `codex`, or any command-line tool) in a terminal tab. Claude Code runs under
your own Claude account (a subscription or an API key), and that account pays for its use. TeamAICoder holds no AI
keys and makes no AI calls of its own. Without an agent, the app still works as a project workspace: files,
terminals, previews and browser tabs.

## Does TeamAICoder send my code or anything about me anywhere?

No. There's no account, no telemetry and no update check in v0.1.1, and the app sends nothing about you or your
files. It goes on the network only for:

- web pages you open in its browser tabs, as any browser would;
- images, fonts and styles that an HTML file you preview asks for from the web, as it would if you opened the file
  in a browser. (Markdown previews never load images from the web.) From v0.1.2, HTML previews load nothing from the
  web until you press **Load remote content** for that preview.

From v0.1.2 there's also an optional new-version check, off until you turn it on (**Help ▸ Check for New Versions**);
it asks GitHub's public releases page once a day and sends no cookies and nothing about you. On Linux, v0.1.2 also
makes sure the built-in spell checker downloads no dictionaries.

Your coding agent talks to its own service, as it would in any terminal. We checked this by recording every request
the app made while opening a project, previewing files and sitting idle. Browser-tab
sign-ins are kept in the app's own profile on your Mac; **View ▸ Clear Browser Data…** (from v0.1.3) or deleting the
profile folder (below) removes them.

## Is it safe to open a repo I don't trust?

Opening a folder doesn't run anything in it. Markdown and HTML files are previewed without running their scripts,
and a previewed file can't reach the rest of the app or your other files. One thing to know in v0.1.1: an HTML file can
still ask for images or styles from the web when you preview it, so whoever made it could see that it was opened,
and from which IP address, as with opening it in a browser. From v0.1.2 that's blocked unless you press **Load remote
content**. A local HTML page opened in a browser tab (by your agent, say)
runs its scripts like any web page, but can only read files in its own folder. What can run code is what you start
yourself:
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
