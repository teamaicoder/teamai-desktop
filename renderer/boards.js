'use strict';

// Issue Tracking board addresses. Shared by the renderer (a plain <script>,
// exposed as window.TacBoards), the main process and the unit tests (require()).
(function (root) {
  const BOARD_URL_MAX = 2000;

  // A typed board address → a normalised http(s) URL, or null
  function normalizeBoardUrl(raw) {
    if (typeof raw !== 'string') return null;
    const s = raw.trim();
    if (!s || s.length > BOARD_URL_MAX) return null;
    try {
      const u = new URL(s);
      return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : null;
    } catch {
      return null;
    }
  }

  // A GitHub Project's address: an organisation's or a user's project, or a
  // repo's projects page. Other pages still open; the dialog says they aren't one.
  function isGitHubProjectUrl(url) {
    const s = String(url || '');
    return /^https:\/\/github\.com\/(orgs|users)\/[^/?#]+\/projects\/\d+([/?#]|$)/.test(s)
      || /^https:\/\/github\.com\/(?!(orgs|users)\/)[^/?#]+\/[^/?#]+\/projects([/?#]|$)/.test(s);
  }

  const api = { BOARD_URL_MAX, normalizeBoardUrl, isGitHubProjectUrl };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TacBoards = api;
})(typeof window !== 'undefined' ? window : globalThis);
