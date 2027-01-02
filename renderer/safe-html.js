'use strict';

// Rendered Markdown is shown in the app's own window, and Markdown files come
// from anywhere (a cloned repo, a download). marked passes raw HTML through,
// so the output is filtered here before it is shown: a fixed list of elements
// and attributes, links and images limited to safe schemes, and no frames,
// scripts, forms, styles or event handlers. The HTML is parsed into an inert
// <template> and its nodes are inserted, never re-parsed from a string.
// window.TacSafeHtml.fragment(html) → DocumentFragment

(function () {
  // Dropped with everything inside them
  const DROP = new Set([
    'SCRIPT', 'STYLE', 'IFRAME', 'FRAME', 'FRAMESET', 'OBJECT', 'EMBED', 'APPLET', 'FORM', 'BASE', 'LINK',
    'META', 'TEMPLATE', 'SVG', 'MATH', 'NOSCRIPT', 'TEXTAREA', 'SELECT', 'BUTTON', 'AUDIO', 'VIDEO',
    'SOURCE', 'TRACK', 'CANVAS', 'PORTAL', 'DIALOG', 'TITLE', 'XMP', 'PLAINTEXT', 'NOEMBED', 'NOFRAMES',
  ]);

  // Kept; anything not here and not in DROP is replaced by its contents
  const KEEP = new Set([
    'A', 'ABBR', 'B', 'BLOCKQUOTE', 'BR', 'CAPTION', 'CITE', 'CODE', 'COL', 'COLGROUP', 'DD', 'DEL', 'DETAILS',
    'DFN', 'DIV', 'DL', 'DT', 'EM', 'FIGCAPTION', 'FIGURE', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'HR', 'I', 'IMG',
    'INPUT', 'INS', 'KBD', 'LI', 'MARK', 'OL', 'P', 'PRE', 'Q', 'S', 'SAMP', 'SMALL', 'SPAN', 'STRONG', 'SUB',
    'SUMMARY', 'SUP', 'TABLE', 'TBODY', 'TD', 'TFOOT', 'TH', 'THEAD', 'TR', 'U', 'UL', 'VAR', 'WBR',
  ]);

  const ATTRS = new Set([
    'href', 'src', 'alt', 'title', 'align', 'colspan', 'rowspan', 'class', 'start', 'width', 'height',
    'open', 'checked', 'disabled', 'type', 'lang', 'dir',
  ]);
  // Not kept: id and name, which could shadow the app's own elements and
  // globals (DOM clobbering); style; and every on* handler.

  // Relative links and images are resolved by the app against the file's folder
  function safeUrl(value, forImage) {
    // Browsers ignore control characters, spaces, tabs and newlines in a
    // scheme ("java\tscript:"), so they're removed before it is checked
    const v = value.replace(/[\u0000-\u0020\u007f]/g, '');
    if (v.startsWith('#')) return true;
    const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(v);
    if (!scheme) return !v.startsWith('//');
    const s = scheme[1].toLowerCase();
    if (forImage) return s === 'file' || s === 'https' || s === 'http' || /^data:image\/(png|gif|jpe?g|webp|avif);/i.test(v);
    return s === 'http' || s === 'https' || s === 'mailto';
  }

  function clean(node) {
    for (const child of [...node.childNodes]) {
      if (child.nodeType === Node.COMMENT_NODE) { child.remove(); continue; }
      if (child.nodeType !== Node.ELEMENT_NODE) continue;
      const tag = child.tagName.toUpperCase();
      if (DROP.has(tag)) { child.remove(); continue; }
      if (!KEEP.has(tag)) {
        clean(child);
        child.replaceWith(...child.childNodes);
        continue;
      }
      for (const attr of [...child.attributes]) {
        const name = attr.name.toLowerCase();
        let ok = ATTRS.has(name);
        if (ok && name === 'href') ok = tag === 'A' && safeUrl(attr.value, false);
        if (ok && name === 'src') ok = tag === 'IMG' && safeUrl(attr.value, true);
        if (ok && name === 'type') ok = tag === 'INPUT' && attr.value.toLowerCase() === 'checkbox';
        if (!ok) child.removeAttribute(attr.name);
      }
      // Task-list check boxes only, and never editable
      if (tag === 'INPUT') {
        if (child.getAttribute('type') !== 'checkbox') { child.remove(); continue; }
        child.setAttribute('disabled', '');
      }
      clean(child);
    }
  }

  function fragment(html) {
    const t = document.createElement('template');
    t.innerHTML = String(html ?? '');
    clean(t.content);
    return t.content;
  }

  window.TacSafeHtml = { fragment };
})();
