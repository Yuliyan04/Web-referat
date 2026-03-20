(function () {
  'use strict';

  const CONFIG = {
    SCROLL_OFFSET: 120,
    BACK_TO_TOP_THRESHOLD: 400,
    COPY_SUCCESS_DURATION: 2000,
    MOBILE_BREAKPOINT: 768,
    DARK_MODE_KEY: 'darkMode'
  };

  const JS_KEYWORDS = [
    'const', 'let', 'var', 'function', 'return', 'if', 'else',
    'for', 'while', 'await', 'async', 'try', 'catch', 'new',
    'true', 'false', 'null', 'import', 'export', 'from'
  ];

  let sectionPositions = [];
  let resizeTimeout = null;

  function safeInit(fn, name) {
    try { fn(); }
    catch (e) { console.error('[main.js] Failed to init ' + name + ':', e); }
  }

  document.addEventListener('DOMContentLoaded', function () {
    safeInit(initDarkMode,               'dark mode');
    safeInit(initScrollProgress,         'scroll progress');
    safeInit(initBackToTop,              'back to top');
    safeInit(initSmoothScrolling,        'smooth scrolling');
    safeInit(initActiveNav,              'active nav');
    safeInit(initTocToggle,              'toc toggle');
    safeInit(initCodeBlocks,             'code blocks');
    safeInit(initSectionAnchors,         'section anchors');
    safeInit(initCookieSequenceDiagram,  'cookie sequence diagram');
  });

  //dark mode stuff
  function initDarkMode() {
    const btn = document.createElement('button');
    btn.id = 'dark-mode-toggle';
    btn.setAttribute('aria-label', 'Превключи тъмен режим');
    btn.setAttribute('title', 'Тъмен / светъл режим');
    document.body.appendChild(btn);

    const saved = localStorage.getItem(CONFIG.DARK_MODE_KEY) === 'true';
    applyDark(saved);

    btn.addEventListener('click', function () {
      const isDark = !document.body.classList.contains('dark-mode');
      applyDark(isDark);
      localStorage.setItem(CONFIG.DARK_MODE_KEY, isDark);
    });

    function applyDark(on) {
      document.body.classList.toggle('dark-mode', on);
      btn.textContent = on ? '☀' : '☾';
      btn.setAttribute('aria-pressed', String(on));
    }
  }

  //reading progress
  function initScrollProgress() {
    const RADIUS = 22;
    const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

    const wrap = document.createElement('div');
    wrap.id = 'reading-progress';
    wrap.title = 'Прочетено';
    wrap.setAttribute('role', 'progressbar');
    wrap.setAttribute('aria-valuemin', '0');
    wrap.setAttribute('aria-valuemax', '100');
    wrap.setAttribute('aria-label', 'Прочетено');

    wrap.innerHTML =
      '<svg viewBox="0 0 52 52" xmlns="http://www.w3.org/2000/svg">' +
        '<circle class="progress-track" cx="26" cy="26" r="' + RADIUS + '"/>' +
        '<circle class="progress-bar"  cx="26" cy="26" r="' + RADIUS + '"/>' +
      '</svg>' +
      '<div class="progress-text">0%</div>';

    document.body.appendChild(wrap);

    const bar  = wrap.querySelector('.progress-bar');
    const text = wrap.querySelector('.progress-text');

    let ticking = false;
    function update() {
      const scrolled = window.scrollY;
      const total = document.documentElement.scrollHeight - window.innerHeight;
      const pct = total > 0 ? Math.min(100, Math.round((scrolled / total) * 100)) : 0;
      const offset = CIRCUMFERENCE - (pct / 100) * CIRCUMFERENCE;
      bar.style.strokeDashoffset = offset;
      text.textContent = pct + '%';
      wrap.setAttribute('aria-valuenow', pct);
      ticking = false;
    }

    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  //back to beginning button
  function initBackToTop() {
    const btn = document.createElement('button');
    btn.id = 'back-to-top';
    btn.innerHTML = '↑';
    btn.title = 'Към началото';
    btn.setAttribute('aria-label', 'Scroll to top');
    document.body.appendChild(btn);

    let ticking = false;
    function update() {
      btn.classList.toggle('visible', window.scrollY > CONFIG.BACK_TO_TOP_THRESHOLD);
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });

    btn.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  function initSmoothScrolling() {
    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener('click', function (e) {
        const id = this.getAttribute('href');
        if (id === '#') return;
        const target = document.querySelector(id);
        if (!target) return;
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        history.pushState(null, '', id);
      });
    });
  }

  //sections navigation 
  function cacheSections() {
    sectionPositions = Array.from(document.querySelectorAll('main section')).map(function (s) {
      return { id: s.id, top: s.offsetTop };
    });
  }

  function initActiveNav() {
    const navLinks = document.querySelectorAll('#table-of-contents a');
    if (!navLinks.length) return;
    cacheSections();

    window.addEventListener('resize', function () {
      clearTimeout(resizeTimeout);
      resizeTimeout = setTimeout(cacheSections, 250);
    });

    let ticking = false;
    function update() {
      const scrollY = window.scrollY;
      let current = sectionPositions[0]?.id || '';
      for (let i = sectionPositions.length - 1; i >= 0; i--) {
        if (scrollY >= sectionPositions[i].top - CONFIG.SCROLL_OFFSET) {
          current = sectionPositions[i].id;
          break;
        }
      }
      navLinks.forEach(function (a) {
        a.classList.toggle('active', a.getAttribute('href') === '#' + current);
      });
      ticking = false;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { requestAnimationFrame(update); ticking = true; }
    }, { passive: true });
    update();
  }

  function initTocToggle() {
    const toc = document.querySelector('#table-of-contents');
    if (!toc) return;
    const h2 = toc.querySelector('h2');
    if (!h2) return;

    const btn = document.createElement('button');
    btn.className = 'toc-toggle';
    btn.setAttribute('aria-label', 'Скрий/покажи съдържанието');
    btn.setAttribute('aria-expanded', 'true');
    btn.textContent = '▼';
    h2.appendChild(btn);

    if (window.innerWidth <= CONFIG.MOBILE_BREAKPOINT) {
      toc.classList.add('collapsed');
      btn.textContent = '▶';
      btn.setAttribute('aria-expanded', 'false');
    }

    btn.addEventListener('click', function (e) {
      e.preventDefault();
      const collapsed = toc.classList.toggle('collapsed');
      btn.textContent = collapsed ? '▶' : '▼';
      btn.setAttribute('aria-expanded', String(!collapsed));
    });
  }


  function initCodeBlocks() {
    document.querySelectorAll('pre code').forEach(function (block) {
      addLineNumbers(block);
      highlightSyntax(block);
    });
    document.querySelectorAll('pre').forEach(function (pre) {
      addCopyButton(pre);
    });
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  function addLineNumbers(block) {
    const lines = block.textContent.split('\n');
    let html = '';
    lines.forEach(function (line, i) {
      if (line.trim() !== '' || i < lines.length - 1) {
        html += '<span class="line-number">' + (i + 1) + '</span>' + escapeHtml(line) + '\n';
      }
    });
    block.innerHTML = html;
  }

  function highlightSyntax(block) {
    let html = block.innerHTML;
    html = html.replace(/(\/\/[^\n]*)/g, '<span class="comment">$1</span>');
    html = html.replace(/(\/\*[\s\S]*?\*\/)/g, '<span class="comment">$1</span>');
    JS_KEYWORDS.forEach(function (kw) {
      html = html.replace(
        new RegExp('\\b(' + kw + ')\\b(?![^<]*<\\/span>)', 'g'),
        '<span class="keyword">$1</span>'
      );
    });
    html = html.replace(/(['"`])(?:(?=(\\?))\2[\s\S])*?\1(?![^<]*<\/span>)/g,
      '<span class="string">$&</span>');
    html = html.replace(/\b(\d+)\b(?![^<]*<\/span>)/g, '<span class="number">$1</span>');
    block.innerHTML = html;
  }

  function addCopyButton(pre) {
    const btn = document.createElement('button');
    btn.className = 'copy-code-btn';
    btn.textContent = '⧉';
    btn.title = 'Копирай кода';
    pre.appendChild(btn);

    btn.addEventListener('click', function () {
      const code = pre.querySelector('code');
      if (!code) return;
      const text = code.textContent.replace(/^\d+/gm, '').trim();
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          showCopied(btn);
        }).catch(function () {
          fallbackCopy(text, btn);
        });
      } else {
        fallbackCopy(text, btn);
      }
    });
  }

  function showCopied(btn) {
    btn.textContent = 'Копирано!';
    btn.classList.add('copied');
    setTimeout(function () {
      btn.textContent = '⧉';
      btn.classList.remove('copied');
    }, CONFIG.COPY_SUCCESS_DURATION);
  }

  function fallbackCopy(text, btn) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.cssText = 'position:fixed;opacity:0;top:0;left:0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showCopied(btn); }
    catch (e) { console.error('Copy failed', e); }
    finally { document.body.removeChild(ta); }
  }


  function initSectionAnchors() {
    document.querySelectorAll('section h2').forEach(function (h2) {
      const id = h2.parentElement.id;
      if (!id) return;
      const a = document.createElement('a');
      a.className = 'section-anchor';
      a.href = '#' + id;
      a.textContent = '#';
      a.title = 'Линк към секцията';
      h2.appendChild(a);
    });
  }


  //diagram 
  function initCookieSequenceDiagram() {
    const diagram = document.querySelector('#cookie-sequence-diagram');
    if (!diagram) return;

    const messages = diagram.querySelectorAll('.seq-message');
    const buttons  = diagram.querySelectorAll('.diagram-btn[data-step]');
    const playBtn  = diagram.querySelector('#play-cookie-seq');
    let playInterval = null;
    let currentStep  = 0;

    function showStep(step) {
      currentStep = step;
      messages.forEach(function (msg, i) {
        msg.classList.toggle('visible', i <= step);
      });
      buttons.forEach(function (btn) {
        btn.classList.toggle('active', parseInt(btn.dataset.step) === step);
      });
    }

    function stopPlay() {
      if (playInterval) {
        clearInterval(playInterval);
        playInterval = null;
        if (playBtn) playBtn.textContent = '▶ Анимирай';
      }
    }

    showStep(0);

    buttons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        stopPlay();
        showStep(parseInt(btn.dataset.step));
      });
    });

    if (playBtn) {
      playBtn.addEventListener('click', function () {
        if (playInterval) { stopPlay(); return; }
        showStep(0);
        playBtn.textContent = '⏸ Пауза';
        playInterval = setInterval(function () {
          const next = currentStep + 1;
          if (next >= messages.length) { stopPlay(); return; }
          showStep(next);
        }, 1200);
      });
    }
  }

})();