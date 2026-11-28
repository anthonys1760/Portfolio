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

// ── CallCatch terminal-glyph launcher (Direction B) ──────────────────────────
// Restyles the CallCatch circle button inside its open shadow root into a
// 56px solid mint circle with a `>_` glyph. Closed resting state floats
// gently on hover (translateY 0 ↔ -6px); open/close state stays still. No
// glow, scale, or status dot. Open: the same 56px circle becomes the close
// control (dark fill, mint ring, mint X). The panel header still has the
// widget's 44px close button. Below 600px the panel starts under the sticky
// header (header height + 12px) with its bottom above this close-state circle.
(function () {
  if (!document.body) return;

  var TERMINAL_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="26" height="26" fill="none" aria-hidden="true" focusable="false">' +
      '<path d="M6.5 7.25 L12.25 12 L6.5 16.75" stroke="#050509" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M13.25 16.75 H19" stroke="#050509" stroke-width="2" stroke-linecap="round"/>' +
    '</svg>';

  var CLOSE_X_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="20" height="20" fill="none" aria-hidden="true" focusable="false">' +
      '<path d="M6 6 L18 18 M18 6 L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>' +
    '</svg>';

  var CIRCLE_CSS = [
    '@import url("https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@500&display=swap");',
    '@keyframes cc-launcher-float{',
    '  0%,100%{transform:translateY(0);}',
    '  50%{transform:translateY(-6px);}',
    '}',
    '.wrap.circle{',
    '  right:calc(24px + env(safe-area-inset-right,0px));',
    '  bottom:calc(24px + env(safe-area-inset-bottom,0px));',
    '  left:auto;',
    '  align-items:flex-end;',
    '}',
    ':host{--cc-panel-top:72px;}',
    '.wrap.circle .panel{max-height:calc(100vh - 128px - env(safe-area-inset-bottom,0px));}',
    '.bubble.launcher-circle{',
    '  width:56px;height:56px;min-width:56px;min-height:56px;padding:0;gap:0;',
    '  border-radius:50%;background:#4bffa5;color:#050509;border:none;',
    '  box-shadow:0 8px 24px rgba(0,0,0,0.38);',
    '  display:inline-flex;align-items:center;justify-content:center;',
    '  position:relative;overflow:visible;flex-shrink:0;',
    '  filter:none;transform:translateY(0);',
    '  transition:transform 0.35s ease-in-out;',
    '}',
    '.status-dot,.bubble .status-dot,.cc-label{display:none !important;}',
    '.bubble.launcher-circle .ico-chat{',
    '  position:relative;inset:auto;width:26px;height:26px;flex-shrink:0;',
    '  display:flex;align-items:center;justify-content:center;',
    '  opacity:1;transform:none;',
    '}',
    '.bubble.launcher-circle .ico-chat svg{display:block;width:26px;height:26px;}',
    '.bubble.launcher-circle .ico-x{',
    '  position:absolute;inset:0;width:56px;height:56px;margin:0;',
    '  border-radius:50%;background:transparent;border:none;box-shadow:none;',
    '  color:#4bffa5;opacity:0;pointer-events:none;',
    '  display:flex;align-items:center;justify-content:center;',
    '}',
    '.bubble.launcher-circle .ico-x svg{width:20px;height:20px;}',
    '.bubble.launcher-circle:active{filter:none;}',
    '.bubble.launcher-circle:focus{outline:none;}',
    '.bubble.launcher-circle:hover,',
    '.bubble.launcher-circle:focus-visible{',
    '  outline:2px solid #4bffa5;outline-offset:3px;',
    '  box-shadow:0 8px 24px rgba(0,0,0,0.38),0 0 0 5px rgba(5,5,9,0.9);',
    '  filter:none;',
    '}',
    /* Closed resting launcher only: gentle hover float. Layout box stays put
       so #back-to-top (fixed to the resting slot) does not jump. */
    '.bubble.launcher-circle:not(.is-open):hover{',
    '  animation:cc-launcher-float 1.8s ease-in-out infinite;',
    '}',
    '.bubble.launcher-circle.is-open{',
    '  width:56px;height:56px;min-width:56px;min-height:56px;padding:0;',
    '  background:transparent;border:none;box-shadow:none;',
    '  animation:none;transform:none;transition:none;',
    '}',
    '.bubble.launcher-circle.is-open:hover,',
    '.bubble.launcher-circle.is-open:focus-visible{',
    '  animation:none;transform:none;',
    '}',
    '.bubble.launcher-circle.is-open .ico-chat{display:none;}',
    '.bubble.launcher-circle.is-open .ico-x{',
    '  width:56px;height:56px;border-radius:50%;',
    '  background:#0b0d10;color:#4bffa5;border:1.5px solid #4bffa5;',
    '  box-shadow:0 8px 24px rgba(0,0,0,0.38);',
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
    '  .bubble.launcher-circle{align-self:flex-end;}',
    '  .wrap.circle .panel{',
    '    width:100%;',
    '    height:calc(100dvh - var(--cc-panel-top,72px) - 92px - env(safe-area-inset-bottom,0px));',
    '    max-height:calc(100dvh - var(--cc-panel-top,72px) - 92px - env(safe-area-inset-bottom,0px));',
    '    min-height:0;',
    '  }',
    '  .wrap.circle .panel .log{min-height:0;overflow-y:auto;}',
    '}',
    '@media (prefers-reduced-motion:reduce){',
    '  .bubble.launcher-circle,',
    '  .bubble.launcher-circle:hover,',
    '  .bubble.launcher-circle:not(.is-open):hover,',
    '  .bubble.launcher-circle .ico,',
    '  .bubble.launcher-circle.is-open .ico{',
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
    style.setAttribute('data-portfolio-launcher', 'circle');
    style.textContent = CIRCLE_CSS;
    root.appendChild(style);

    btn.classList.remove('launcher-pill');
    btn.classList.add('launcher-circle');
    icoChat.innerHTML = TERMINAL_SVG;

    var leftoverLabel = btn.querySelector('.cc-label');
    if (leftoverLabel && leftoverLabel.parentNode) leftoverLabel.parentNode.removeChild(leftoverLabel);

    hideStatusDots(root);
    if (icoX) icoX.innerHTML = CLOSE_X_SVG;

    syncAria(btn);
    applyPanelTop(host);
    var ariaMo = new MutationObserver(function () { syncAria(btn); });
    ariaMo.observe(btn, { attributes: true, attributeFilter: ['aria-label', 'aria-expanded', 'class'] });

    var panel = root.querySelector('#cc-panel, .panel');
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      var open = (panel && panel.classList.contains('open')) ||
        btn.classList.contains('is-open') ||
        btn.getAttribute('aria-expanded') === 'true';
      if (!open) return;
      requestAnimationFrame(function () {
        var stillOpen = (panel && panel.classList.contains('open')) ||
          btn.classList.contains('is-open') ||
          btn.getAttribute('aria-expanded') === 'true';
        if (stillOpen) btn.click();
        btn.focus();
      });
    });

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
