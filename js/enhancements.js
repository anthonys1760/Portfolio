/* enhancements.js — count-up, back-to-top, scrollspy, reading progress */

// ── Reading progress bar ──────────────────────────────────────────────────────
// Only activates on blog post pages (presence of .post-wrap)
(function () {
  if (!document.querySelector('.post-wrap')) return;

  var bar = document.createElement('div');
  bar.id = 'reading-progress';
  document.body.appendChild(bar);

  window.addEventListener('scroll', function () {
    var doc = document.documentElement;
    var scrolled = doc.scrollTop || document.body.scrollTop;
    var total = doc.scrollHeight - doc.clientHeight;
    bar.style.width = (total > 0 ? (scrolled / total) * 100 : 0) + '%';
  }, { passive: true });
})();

// ── Count-up animation ────────────────────────────────────────────────────────
// Triggers on .about-stat .num elements when they scroll into view.
// Only values that start with a number (e.g. "15+") are counted up.
(function () {
  var statsWrap = document.querySelector('.about-stats');
  if (!statsWrap) return;

  var nums = statsWrap.querySelectorAll('.num');
  if (!nums.length) return;

  // Authored text is already the final value; skip the count-up entirely.
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function parseNum(text) {
    if (!/^\s*\d[\d,]*/.test(text)) return null;
    var suffix = text.replace(/[\d,]/g, '').trim();
    var value = parseInt(text.replace(/[^\d]/g, ''), 10);
    if (isNaN(value)) return null;
    return { value: value, suffix: suffix };
  }

  function animateNum(el, target, suffix, duration) {
    if (isNaN(target)) return;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var progress = Math.min((ts - start) / duration, 1);
      var eased = 1 - Math.pow(1 - progress, 3); // ease-out cubic
      var current = Math.floor(eased * target);
      if (isNaN(current)) return;
      el.textContent = current.toLocaleString('en-US') + suffix;
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString('en-US') + suffix;
    }
    requestAnimationFrame(step);
  }

  var fired = false;
  var observer = new IntersectionObserver(function (entries) {
    if (!entries[0].isIntersecting || fired) return;
    fired = true;
    nums.forEach(function (el) {
      var p = parseNum(el.textContent);
      if (!p || isNaN(p.value)) return;
      animateNum(el, p.value, p.suffix, p.value > 1000 ? 2000 : 1200);
    });
  }, { threshold: 0.4 });

  observer.observe(statsWrap);
})();

// ── Back-to-top button ────────────────────────────────────────────────────────
(function () {
  var btn = document.createElement('button');
  btn.id = 'back-to-top';
  btn.setAttribute('aria-label', 'Back to top');
  btn.innerHTML = '&#8679;';
  document.body.appendChild(btn);

  var chatOpen = false;

  function syncVisible() {
    var show = window.scrollY > 400 && !chatOpen;
    btn.classList.toggle('visible', show);
    btn.classList.toggle('chat-open', chatOpen);
  }

  window.addEventListener('scroll', syncVisible, { passive: true });
  syncVisible();

  btn.addEventListener('click', function () {
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
  });

  // Hide while the CallCatch panel is open so the control never overlaps
  // the chat dialog or the close-state launcher.
  function bindPanel(root) {
    var panel = root.querySelector('#cc-panel, .panel');
    var bubble = root.querySelector('button.bubble[aria-controls="cc-panel"]');
    if (!panel) return false;

    function syncChat() {
      chatOpen = panel.classList.contains('open') ||
        (bubble && (bubble.classList.contains('is-open') || bubble.getAttribute('aria-expanded') === 'true'));
      syncVisible();
    }

    var mo = new MutationObserver(syncChat);
    mo.observe(panel, { attributes: true, attributeFilter: ['class', 'aria-hidden'] });
    if (bubble) mo.observe(bubble, { attributes: true, attributeFilter: ['class', 'aria-expanded'] });
    syncChat();
    return true;
  }

  function scan() {
    var children = document.body.children;
    for (var i = 0; i < children.length; i++) {
      if (children[i].shadowRoot && bindPanel(children[i].shadowRoot)) return true;
    }
    return false;
  }

  if (!scan()) {
    var observer = new MutationObserver(function () {
      if (scan()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true });
  }
})();

// ── CallCatch live demo link (#callcatch-demo) ────────────────────────────────
(function () {
  function findLauncher() {
    var children = document.body ? document.body.children : [];
    for (var s = 0; s < children.length; s++) {
      var sr = children[s].shadowRoot;
      if (!sr) continue;
      var shadowBtn = sr.querySelector('button.bubble[aria-controls="cc-panel"]');
      if (shadowBtn) return shadowBtn;
    }
    var nodes = document.querySelectorAll('button, a, [role="button"]');
    for (var i = 0; i < nodes.length; i++) {
      var el = nodes[i];
      var label = ((el.getAttribute('aria-label') || '') + ' ' + (el.getAttribute('title') || '')).toLowerCase();
      if (label.indexOf('callcatch') !== -1) {
        var style = window.getComputedStyle(el);
        if (style.position === 'fixed' || style.position === 'absolute') return el;
      }
    }
    var candidates = document.querySelectorAll('[class*="callcatch" i], [id*="callcatch" i], [class*="CallCatch"]');
    for (var j = 0; j < candidates.length; j++) {
      var node = candidates[j];
      if (node.tagName === 'BUTTON' || node.getAttribute('role') === 'button') return node;
      var btn = node.querySelector('button, [role="button"]');
      if (btn) return btn;
    }
    return null;
  }

  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[href="#callcatch-demo"]');
    if (!link) return;
    if (window.CallCatch && typeof window.CallCatch.open === 'function') {
      e.preventDefault();
      window.CallCatch.open();
      return;
    }
    var launcher = findLauncher();
    if (!launcher) return;
    e.preventDefault();
    if (typeof launcher.focus === 'function') launcher.focus();
    if (typeof launcher.click === 'function') launcher.click();
  });
})();

// ── CallCatch Ask-me pill launcher (Direction C) ──────────────────────────────
// Restyles the CallCatch circle button inside its open shadow root into a
// 44px mint-bordered "Ask me" pill. No bob, glow, or hover float.
(function () {
  if (!document.body) return;

  var OCTO_HEAD_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="22" height="22" fill="none" aria-hidden="true" focusable="false">' +
      '<path d="M6.6 10.9c0-4.35 2.3-7.4 5.4-7.4s5.4 3.05 5.4 7.4c0 3.1-1.85 5.35-5.4 5.35s-5.4-2.25-5.4-5.35z" stroke="#4bffa5" stroke-width="2" stroke-linejoin="round"/>' +
      '<circle cx="10.05" cy="10.15" r="1.2" fill="#4bffa5"/>' +
      '<circle cx="13.95" cy="10.15" r="1.2" fill="#4bffa5"/>' +
      '<path d="M9.15 16c-.7 1.85-2.25 3.05-3.85 3.05" stroke="#4bffa5" stroke-width="2" stroke-linecap="round"/>' +
      '<path d="M14.85 16c.7 1.85 2.25 3.05 3.85 3.05" stroke="#4bffa5" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';

  var CLOSE_X_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true" focusable="false">' +
      '<path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
    '</svg>';

  var PILL_CSS = [
    '@import url("https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@500&display=swap");',
    '.wrap.circle{',
    '  right:calc(24px + env(safe-area-inset-right,0px));',
    '  bottom:calc(24px + env(safe-area-inset-bottom,0px));',
    '  left:auto;',
    '  align-items:flex-end;',
    '}',
    ':host{--cc-panel-top:72px;}',
    '.wrap.circle .panel{max-height:calc(100vh - 116px - env(safe-area-inset-bottom,0px));}',
    '.bubble.launcher-pill{',
    '  height:44px;min-height:44px;min-width:44px;width:auto;',
    '  padding:0 16px 0 11px;gap:8px;border-radius:999px;',
    '  background:#0b0d10;color:#4bffa5;border:1px solid #4bffa5;',
    '  box-shadow:0 8px 24px rgba(0,0,0,0.4);',
    '  font-family:"Roboto Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;',
    '  font-size:13px;font-weight:500;letter-spacing:0.02em;line-height:1;',
    '  display:inline-flex;align-items:center;justify-content:flex-start;',
    '  position:relative;overflow:visible;flex-shrink:0;',
    '  filter:none;transform:none;',
    '}',
    '.bubble.launcher-pill .cc-label{',
    '  color:#e9eee7;white-space:nowrap;pointer-events:none;',
    '}',
    '.status-dot,.bubble .status-dot{display:none !important;}',
    '.bubble.launcher-pill .ico-chat{',
    '  position:relative;inset:auto;width:22px;height:22px;flex-shrink:0;',
    '  display:flex;align-items:center;justify-content:center;',
    '  opacity:1;transform:none;',
    '}',
    '.bubble.launcher-pill .ico-chat svg{display:block;width:22px;height:22px;}',
    '.bubble.launcher-pill .ico-x{',
    '  position:absolute;inset:0;width:auto;height:auto;margin:0;',
    '  border-radius:50%;background:transparent;border:none;box-shadow:none;',
    '  color:#4bffa5;opacity:0;pointer-events:none;',
    '}',
    '.bubble.launcher-pill .ico-x svg{width:20px;height:20px;}',
    '.bubble.launcher-pill:hover,',
    '.bubble.launcher-pill:active{filter:none;transform:none;}',
    '.bubble.launcher-pill:focus{outline:none;}',
    '.bubble.launcher-pill:hover,',
    '.bubble.launcher-pill:focus-visible{',
    '  outline:2px solid #4bffa5;outline-offset:3px;',
    '  box-shadow:0 8px 24px rgba(0,0,0,0.4),0 0 0 5px rgba(5,5,9,0.9);',
    '  filter:none;transform:none;',
    '}',
    '.bubble.launcher-pill.is-open{',
    '  width:44px;height:44px;min-width:44px;padding:0;gap:0;',
    '  border-radius:50%;background:#0b0d10;border:1px solid #4bffa5;',
    '  justify-content:center;',
    '}',
    '.bubble.launcher-pill.is-open .ico-chat,',
    '.bubble.launcher-pill.is-open .cc-label{display:none;}',
    '.bubble.launcher-pill.is-open .ico-x{',
    '  opacity:1;transform:none;pointer-events:none;',
    '}',
    '.panel{',
    '  background:#0b0d10;border:1px solid rgba(75,255,165,0.22);',
    '  border-radius:16px;box-shadow:0 18px 50px rgba(0,0,0,0.55);overflow:hidden;',
    '}',
    '.head{',
    '  background:#0b0d10;color:#e9eee7;',
    '  border-bottom:1px solid rgba(75,255,165,0.16);',
    '  box-shadow:inset 0 2px 0 #4bffa5;',
    '  min-height:52px;',
    '  font-family:"Roboto Mono",ui-monospace,"SF Mono",Menlo,Consolas,monospace;',
    '  font-weight:500;',
    '}',
    '.head button{color:#4bffa5;}',
    '.log{background:#050509;}',
    '.form{background:#0b0d10;border-top:1px solid rgba(75,255,165,0.16);}',
    '.foot,.brand{background:#0b0d10;}',
    '@media (max-width:599px){',
    '  .wrap.circle{',
    '    left:calc(16px + env(safe-area-inset-left,0px));',
    '    right:calc(24px + env(safe-area-inset-right,0px));',
    '    bottom:calc(24px + env(safe-area-inset-bottom,0px));',
    '    align-items:stretch;',
    '  }',
    '  .bubble.launcher-pill{align-self:flex-end;}',
    '  .wrap.circle .panel{',
    '    width:100%;',
    '    height:calc(100dvh - var(--cc-panel-top,72px) - 78px - env(safe-area-inset-bottom,0px));',
    '    max-height:calc(100dvh - var(--cc-panel-top,72px) - 78px - env(safe-area-inset-bottom,0px));',
    '    min-height:0;',
    '  }',
    '  .wrap.circle .panel .log{min-height:0;overflow-y:auto;}',
    '}',
    '@media (prefers-reduced-motion:reduce){',
    '  .bubble.launcher-circle,',
    '  .bubble.launcher-pill,',
    '  .bubble.launcher-circle:hover,',
    '  .bubble.launcher-pill:hover,',
    '  .bubble.launcher-circle .ico,',
    '  .bubble.launcher-circle.is-open .ico,',
    '  .bubble.launcher-pill .ico,',
    '  .bubble.launcher-pill.is-open .ico{',
    '    animation:none !important;transition:none !important;transform:none !important;',
    '  }',
    '}'
  ].join('\n');

  function loadMono() {
    if (document.getElementById('cc-roboto-mono')) return;
    var link = document.createElement('link');
    link.id = 'cc-roboto-mono';
    link.rel = 'stylesheet';
    link.href = 'https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@500&display=swap';
    document.head.appendChild(link);
  }

  function syncAria(btn) {
    var open = btn.classList.contains('is-open') || btn.getAttribute('aria-expanded') === 'true';
    var want = open ? 'Close chat' : 'Open chat';
    if (btn.getAttribute('aria-label') !== want) btn.setAttribute('aria-label', want);
  }

  function headerPanelTop() {
    var header = document.querySelector('header.header') ||
      document.querySelector('.header') ||
      document.querySelector('header');
    var h = 60;
    if (header) {
      var r = header.getBoundingClientRect();
      h = Math.max(r.height, header.offsetHeight || 0, 60);
    }
    return Math.round(h) + 12;
  }

  function applyPanelTop(host) {
    if (!host || !host.style) return;
    host.style.setProperty('--cc-panel-top', headerPanelTop() + 'px');
  }

  function hideStatusDots(root) {
    if (!root) return;
    var dots = root.querySelectorAll('.status-dot');
    for (var i = 0; i < dots.length; i++) {
      dots[i].setAttribute('hidden', '');
      dots[i].style.display = 'none';
    }
  }

  function upgradeRoot(root, host) {
    if (!root || root.querySelector('style[data-portfolio-launcher]')) return false;
    var btn = root.querySelector('button.bubble[aria-controls="cc-panel"]');
    var icoChat = btn && btn.querySelector('.ico-chat');
    var icoX = btn && btn.querySelector('.ico-x');
    if (!btn || !icoChat) return false;

    loadMono();

    var style = document.createElement('style');
    style.setAttribute('data-portfolio-launcher', 'pill');
    style.textContent = PILL_CSS;
    root.appendChild(style);

    btn.classList.add('launcher-pill');
    icoChat.innerHTML = OCTO_HEAD_SVG;

    if (!btn.querySelector('.cc-label')) {
      var label = document.createElement('span');
      label.className = 'cc-label';
      label.setAttribute('aria-hidden', 'true');
      label.textContent = 'Ask me';
      icoChat.insertAdjacentElement('afterend', label);
    }

    hideStatusDots(root);
    if (icoX) icoX.innerHTML = CLOSE_X_SVG;

    syncAria(btn);
    applyPanelTop(host);
    var ariaMo = new MutationObserver(function () { syncAria(btn); });
    ariaMo.observe(btn, { attributes: true, attributeFilter: ['aria-label', 'aria-expanded', 'class'] });

    window.addEventListener('resize', function () { applyPanelTop(host); }, { passive: true });
    if (typeof ResizeObserver === 'function') {
      var header = document.querySelector('header.header') || document.querySelector('.header');
      if (header) {
        var ro = new ResizeObserver(function () { applyPanelTop(host); });
        ro.observe(header);
      }
    }

    return true;
  }

  function scan() {
    var children = document.body.children;
    for (var i = 0; i < children.length; i++) {
      var host = children[i];
      if (host.shadowRoot && upgradeRoot(host.shadowRoot, host)) return true;
    }
    return false;
  }

  if (scan()) return;

  var observer = new MutationObserver(function () {
    if (scan()) observer.disconnect();
  });
  observer.observe(document.body, { childList: true });

  document.addEventListener('DOMContentLoaded', function () {
    if (scan()) observer.disconnect();
  });
  window.addEventListener('load', function () {
    if (scan()) observer.disconnect();
  });
})();

// ── Scrollspy — auto-highlight current page in nav ───────────────────────────
(function () {
  var path = window.location.pathname;

  var map = {
    '/index.html': 'home',
    '/':           'home',
    '/about.html': 'about',
    '/portfolio.html': 'portfolio',
    '/blog/':      'blog',
    '/blog/index.html': 'blog',
    '/contact.html': 'contact',
  };

  // Blog post pages
  if (path.indexOf('/blog/posts/') !== -1) map[path] = 'blog';

  var key = map[path];
  if (!key) return;

  document.querySelectorAll('.header .top-menu .menu li a').forEach(function (a) {
    var href = a.getAttribute('href') || '';
    var match = false;
    if (key === 'home' && (href === 'index.html' || href === '/index.html' || href === '/' || href === '/index.html')) match = true;
    if (key === 'about' && href.indexOf('about.html') !== -1) match = true;
    if (key === 'portfolio' && href.indexOf('portfolio.html') !== -1) match = true;
    if (key === 'blog' && href.indexOf('/blog') !== -1) match = true;
    if (key === 'contact' && /contact\.html$/.test(href)) match = true;

    var li = a.parentElement;
    if (match) {
      li.classList.add('current-menu-item');
      a.setAttribute('aria-current', 'page');
    } else {
      li.classList.remove('current-menu-item');
      a.removeAttribute('aria-current');
    }
  });
})();
