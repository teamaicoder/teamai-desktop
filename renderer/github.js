'use strict';

// GitHub account button at the right of the top bar: sign in with a device
// code, show the account, sign out. Main holds the token; this file only sees
// { signedIn, account, pending, configured, persistent } from github:status.

(function () {
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

  let status = { configured: false, signedIn: false };
  let note = '';          // one-line message under the panel's heading
  let signedOutRevoke = false;
  let btn, panel;

  function buttonLabel() {
    if (status.signedIn && status.account) return `@${status.account.login}`;
    if (status.signedIn) return 'GitHub (offline)';
    if (status.pending) return 'Signing in…';
    return 'Sign in to GitHub';
  }

  function renderButton() {
    // A build without a client ID can't sign in, so it shows no button (one
    // already signed in from another build still sees it, to sign out)
    // (hidden until the first status arrives, so it never flashes up)
    btn.hidden = !status.configured && !status.signedIn;
    if (btn.hidden) closePanel();   // e.g. just signed out in such a build
    btn.textContent = buttonLabel();
    btn.classList.toggle('signed-in', !!status.signedIn);
    btn.title = status.signedIn && status.account
      ? `Signed in to GitHub as ${status.account.login}`
      : 'Sign in to GitHub';
  }

  function panelHtml() {
    const noteHtml = note ? `<p class="gh-note">${esc(note)}</p>` : '';
    if (status.signedIn) {
      const a = status.account;
      return `
        <h3>GitHub</h3>
        ${a ? `<p class="gh-account">Signed in as <strong>${esc(a.login)}</strong>${a.name ? ` (${esc(a.name)})` : ''}</p>`
            : `<p class="gh-account">Signed in. GitHub can't be reached just now.</p>`}
        ${status.persistent ? '' : `<p class="gh-note">This computer has no keychain the app can use, so you'll sign in again next time.</p>`}
        ${noteHtml}
        <div class="gh-actions"><button class="gh-btn" data-gh="sign-out">Sign out</button></div>`;
    }
    if (status.pending) {
      return `
        <h3>Sign in to GitHub</h3>
        <p>Enter this code on GitHub's device page:</p>
        <p class="gh-code">${esc(status.pending.userCode)}</p>
        <p class="gh-note">Waiting for you to approve it on GitHub…</p>
        ${noteHtml}
        <div class="gh-actions">
          <button class="gh-btn primary" data-gh="open">Copy code and open GitHub</button>
          <button class="gh-btn" data-gh="cancel">Cancel</button>
        </div>`;
    }
    if (!status.configured) {
      return `
        <h3>Sign in to GitHub</h3>
        <p>GitHub sign-in isn't set up in this build yet.</p>
        <p class="gh-note">Boards in Issues still work with the sign-in you use in the app's browser tabs.</p>`;
    }
    return `
      <h3>Sign in to GitHub</h3>
      <p>GitHub gives you a short code to enter in your browser. TeamAICoder only sees your account name.</p>
      ${noteHtml}
      ${signedOutRevoke ? `<p class="gh-note">To remove TeamAICoder's access on GitHub as well, <a href="#" data-gh="revoke">open GitHub's settings</a>.</p>` : ''}
      <div class="gh-actions"><button class="gh-btn primary" data-gh="sign-in">Sign in</button></div>`;
  }

  function renderPanel() {
    if (panel.hidden) return;
    panel.innerHTML = panelHtml();
    const r = btn.getBoundingClientRect();
    panel.style.top = `${Math.round(r.bottom + 4)}px`;
    panel.style.right = `${Math.max(8, Math.round(window.innerWidth - r.right))}px`;
  }

  function render() { renderButton(); renderPanel(); }

  // Web views are native layers drawn over the page, so they're hidden while
  // the panel is open, as for the project menu (app.js)
  function openPanel() {
    panel.hidden = false;
    if (typeof hideNativeViews === 'function') hideNativeViews();
    renderPanel();
  }
  function closePanel() {
    if (panel.hidden) return;
    panel.hidden = true;
    note = '';
    if (typeof restoreNativeViews === 'function') restoreNativeViews();
  }

  async function refresh() {
    status = await window.api.githubStatus();
    if (status.revoked) note = 'GitHub no longer accepts the saved sign-in, so you are signed out.';
    render();
  }

  async function act(kind) {
    note = '';
    if (kind === 'sign-in') {
      signedOutRevoke = false;
      const res = await window.api.githubSignIn();
      if (!res.ok) { note = res.message; render(); return; }
      await window.api.githubOpenVerification();
      await refresh();
    } else if (kind === 'open') {
      await window.api.githubOpenVerification();
      note = 'Code copied.';
      render();
    } else if (kind === 'cancel') {
      await window.api.githubCancel();
      await refresh();
    } else if (kind === 'sign-out') {
      const res = await window.api.githubSignOut();
      signedOutRevoke = !!res.revokeUrl;
      note = 'Signed out.';
      await refresh();
    } else if (kind === 'revoke') {
      await window.api.githubOpenRevoke();
    }
  }

  function init() {
    btn = document.getElementById('github-account');
    panel = document.getElementById('github-panel');
    if (!btn || !panel) return;
    btn.addEventListener('click', () => (panel.hidden ? openPanel() : closePanel()));
    panel.addEventListener('click', e => {
      const el = e.target.closest('[data-gh]');
      if (!el) return;
      e.preventDefault();
      act(el.dataset.gh);
    });
    document.addEventListener('mousedown', e => {
      if (!panel.hidden && !e.target.closest('#github-panel') && !e.target.closest('#github-account')) closePanel();
    });
    window.addEventListener('keydown', e => { if (e.key === 'Escape' && !panel.hidden) closePanel(); });
    window.api.onGithubEvent(ev => {
      if (ev.type === 'signed-in') { status = ev.status; note = ''; render(); }
      else if (ev.type === 'error') { note = ev.message; refresh(); }
    });
    refresh();
  }

  window.TacGithub = { init, refresh };
})();
