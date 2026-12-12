/* Interview Hub: router, renderer, drill engine, progress store. No modules, works from file://. */
(function () {
  'use strict';

  var PROJECTS = window.PROJECTS || {};
  var SIMS = window.SIMS || {};
  var app = document.getElementById('app');

  /* ---------- tiny DOM helper ---------- */
  function h(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        var v = attrs[k];
        if (v == null || v === false) continue;
        if (k === 'class') e.className = v;
        else if (k === 'html') e.innerHTML = v;
        else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), v);
        else e.setAttribute(k, v === true ? '' : v);
      }
    }
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    return e;
  }
  function add(parent, c) {
    if (c == null || c === false) return;
    if (Array.isArray(c)) { c.forEach(function (x) { add(parent, x); }); return; }
    parent.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
  }
  function clear(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  /* ---------- progress store (localStorage with in-memory fallback) ---------- */
  var KEY = 'ihub.v1';
  var data = { cards: {}, lastDrill: {} };
  var storageOk = true;
  (function load() {
    try {
      var raw = localStorage.getItem(KEY);
      if (raw) {
        var p = JSON.parse(raw);
        if (p && typeof p === 'object') { data.cards = p.cards || {}; data.lastDrill = p.lastDrill || {}; }
      }
    } catch (e) { storageOk = false; }
  })();
  function save() {
    try { localStorage.setItem(KEY, JSON.stringify(data)); storageOk = true; } catch (e) { storageOk = false; }
  }

  /* ---------- Leitner scheduling ---------- */
  var MIN = 60000, DAY = 86400000;
  var INTERVALS = [0, 10 * MIN, DAY, 3 * DAY, 7 * DAY];
  function projectList() {
    return Object.keys(PROJECTS).map(function (k) { return PROJECTS[k]; })
      .sort(function (a, b) { return (a.order || 99) - (b.order || 99); });
  }
  function cardsOf(p) {
    return (p.questions || []).map(function (q, i) {
      return { id: p.id + ':' + i, pid: p.id, lvl: q.lvl, q: q.q, a: q.a };
    });
  }
  function allCards() {
    var out = [];
    projectList().forEach(function (p) { out = out.concat(cardsOf(p)); });
    return out;
  }
  function isDue(c, now) {
    var s = data.cards[c.id];
    if (!s) return false;
    return now >= s.last + INTERVALS[Math.min(s.box, 4)];
  }
  function buildSession(cards, level, weakOnly) {
    var now = Date.now();
    var pool = cards.filter(function (c) { return level === 'all' || c.lvl === level; });
    var due = pool.filter(function (c) { return isDue(c, now) && (!weakOnly || data.cards[c.id].box <= 1); });
    due.sort(function (a, b) { return data.cards[a.id].box - data.cards[b.id].box; });
    var unseen = weakOnly ? [] : pool.filter(function (c) { return !data.cards[c.id]; });
    return due.concat(unseen).slice(0, 15);
  }
  function grade(id, g) {
    var s = data.cards[id] || { box: 0, last: 0, seen: 0, got: 0 };
    s.seen += 1; s.last = Date.now();
    if (g === 'got') { s.box = Math.min(4, s.box + 1); s.got += 1; }
    else if (g === 'shaky') s.box = 1;
    else s.box = 0;
    data.cards[id] = s;
    save();
  }
  function stats(p) {
    var cs = cardsOf(p), seen = 0, got = 0, weak = 0;
    cs.forEach(function (c) {
      var s = data.cards[c.id];
      if (s) { seen++; if (s.box >= 3) got++; if (s.box <= 1) weak++; }
    });
    return { total: cs.length, seen: seen, got: got, weak: weak };
  }
  function ago(ts) {
    if (!ts) return 'never drilled';
    var d = Date.now() - ts;
    if (d < MIN) return 'drilled just now';
    if (d < 3600000) return 'drilled ' + Math.round(d / MIN) + ' min ago';
    if (d < DAY) return 'drilled ' + Math.round(d / 3600000) + ' h ago';
    return 'drilled ' + Math.round(d / DAY) + ' d ago';
  }

  /* ---------- router ---------- */
  var cleanup = null;
  function route() {
    if (cleanup) { cleanup(); cleanup = null; }
    var hash = (location.hash || '#home').replace(/^#/, '');
    var parts = hash.split('/');
    window.scrollTo(0, 0);
    clear(app);
    if (parts[0] === 'p' && PROJECTS[parts[1]]) {
      if (parts[2] === 'drill') renderDrill(PROJECTS[parts[1]].id);
      else renderProject(PROJECTS[parts[1]]);
    } else if (parts[0] === 'drill') {
      renderDrill(null, parts[1] === 'weak');
    } else if (parts[0] === 'basics') {
      renderBasics(parts[1]);
    } else {
      if (parts[0] !== 'home') { location.replace('#home'); return; }
      renderHome();
    }
    renderFooter();
  }
  window.addEventListener('hashchange', route);

  /* ---------- home ---------- */
  function renderHome() {
    var list = projectList();
    var weakTotal = 0;
    list.forEach(function (p) { weakTotal += stats(p).weak; });
    app.appendChild(h('div', { class: 'hero' },
      h('h1', null, 'Understand the projects, then explain them'),
      h('p', null, 'Every project page starts from zero: a plain story, an everyday comparison, and the words you need. Then it shows the parts, walks through what happens step by step, and lets you try a working model. At the end are the interview pitch, the honest limits, and practice questions.')));
    if (FOUND.length) app.appendChild(h('div', { class: 'startbox' },
      h('div', null, h('b', null, 'Never studied computers or networks? '), 'Start with the basics: ten short explainers on servers, networks, databases and machine learning.'),
      h('a', { class: 'btn primary', href: '#basics', style: 'text-decoration:none' }, 'Read the basics')));
    var wrap = h('div', { class: 'plist' });
    list.forEach(function (p, i) {
      var s = stats(p);
      var pct = s.total ? Math.round(100 * s.got / s.total) : 0;
      wrap.appendChild(h('div', { class: 'pitem' },
        h('div', { class: 'pnum' }, String(i + 1).padStart(2, '0')),
        h('div', null,
          h('h2', null, h('a', { href: '#p/' + p.id }, p.title)),
          h('p', { class: 'muted' }, p.tagline),
          h('div', { class: 'pmeta' },
            h('span', null, s.seen + '/' + s.total + ' cards seen'),
            h('span', null, s.got + ' solid'),
            h('span', null, s.weak + ' weak'),
            h('span', null, ago(data.lastDrill[p.id]))),
          h('div', { class: 'bar', title: pct + '% solid' }, h('i', { style: 'width:' + pct + '%' }))),
        h('div', { class: 'pside' },
          p.priority ? h('span', { class: 'tag' }, 'priority') : null,
          h('a', { class: 'btn primary', href: '#p/' + p.id, style: 'text-decoration:none' }, 'Open'),
          h('a', { class: 'btn', href: '#p/' + p.id + '/drill', style: 'text-decoration:none' }, 'Drill'))));
    });
    app.appendChild(wrap);
    app.appendChild(h('div', { class: 'row', style: 'margin-top:22px' },
      h('a', { class: 'btn primary', href: '#drill', style: 'text-decoration:none' }, 'Mixed drill'),
      h('a', { class: 'btn', href: '#drill/weak', style: 'text-decoration:none' }, 'Drill weak cards (' + weakTotal + ')')));
  }

  /* ---------- project page ---------- */
  function renderProject(p) {
    setTerms(p.basics || []);
    var sections = [];
    function sec(id, title, build) { sections.push({ id: id, title: title, build: build }); }

    if (p.intro) sec('intro', 'Start here', function () { return introBlock(p); });
    if (p.basics && p.basics.length) sec('words', 'Words you need first', function () { return basicsBlock(p); });
    if (p.problem && p.problem.length) sec('problem', 'The problem', function () { return h('div', null, p.problem.map(function (t) { return h('p', null, t); })); });
    if (p.architecture) sec('arch', 'The parts', function () { return archBlock(p.architecture); });
    if (p.flows && p.flows.length) sec('flows', 'Step by step', function () { return flowsBlock(p.flows); });
    if (p.sim && SIMS[p.sim]) sec('sim', 'Try it yourself', function () { return simBlock(p); });
    if (p.concepts && p.concepts.length) sec('concepts', 'Ideas explained', function () { return conceptsBlock(p); });
    if (p.decisions && p.decisions.length) sec('decisions', 'Design choices', function () { return decisionsBlock(p.decisions); });
    if (p.numbers && p.numbers.length) sec('numbers', 'Numbers to quote', function () { return numbersBlock(p.numbers); });
    if (p.pitch) sec('pitch', 'Say it in an interview', function () { return pitchBlock(p); });
    if (p.weaknesses && p.weaknesses.length) sec('weak', 'Honest limits', function () { return weakBlock(p.weaknesses); });
    if (p.corrections && p.corrections.length) sec('corr', 'Docs vs code', function () { return corrBlock(p.corrections); });
    if (p.role) sec('role', 'My focus', function () { return roleBlock(p.role); });
    if (p.questions && p.questions.length) sec('drill', 'Practice questions', function () { return drillEntry(p); });

    var railLinks = h('div', { class: 'railbox' }, h('h4', null, 'On this page'));
    var main = h('div', null);
    main.appendChild(h('div', { class: 'phead' },
      h('div', { class: 'row' }, p.priority ? h('span', { class: 'tag' }, 'priority') : null, h('a', { href: '#home' }, '← all projects')),
      h('h1', null, p.title),
      h('p', { class: 'tag-line' }, p.tagline),
      h('div', { class: 'chips' }, (p.stack || []).map(function (s) { return h('span', { class: 'chip' }, s); })),
      p.team ? h('p', { class: 'team' }, p.team) : null,
      h('p', { class: 'muted' }, 'Repo: ', h('a', { href: p.repo, target: '_blank', rel: 'noopener' }, p.repo), ' · local: ', h('code', null, p.local || ''))));

    sections.forEach(function (s, i) {
      var num = String(i + 1).padStart(2, '0');
      var el = h('section', { class: 'blk', id: 's-' + s.id }, h('h2', { class: 'sec' }, h('span', null, num), s.title));
      el.appendChild(s.build());
      main.appendChild(el);
      railLinks.appendChild(h('a', { href: '#p/' + p.id, 'data-t': 's-' + s.id, onclick: function (ev) { ev.preventDefault(); var t = document.getElementById('s-' + s.id); if (t) t.scrollIntoView({ behavior: 'auto', block: 'start' }); } }, num + '  ' + s.title));
    });

    var rail = h('nav', { class: 'rail', 'aria-label': 'Sections' },
      h('button', { type: 'button', class: 'railtoggle', 'aria-expanded': 'false', onclick: function (ev) { var o = rail.classList.toggle('open'); ev.currentTarget.setAttribute('aria-expanded', o ? 'true' : 'false'); } }, 'Sections ▾'),
      railLinks);
    app.appendChild(h('div', { class: 'shell' }, rail, main));
    linkTerms(main, p.basics || []);

    // scroll spy
    var links = railLinks.querySelectorAll('a[data-t]');
    function spy() {
      var cur = null, y = 110;
      sections.forEach(function (s) { var el = document.getElementById('s-' + s.id); if (el && el.getBoundingClientRect().top <= y) cur = 's-' + s.id; });
      for (var i = 0; i < links.length; i++) links[i].classList.toggle('on', links[i].getAttribute('data-t') === cur);
    }
    window.addEventListener('scroll', spy, { passive: true });
    spy();
    var prevCleanup = cleanup;
    cleanup = function () { window.removeEventListener('scroll', spy); if (prevCleanup) prevCleanup(); };
  }

  /* ---------- beginner layer: intro, word list, hover definitions ---------- */
  var FOUND = window.FOUNDATIONS || [];
  var currentTerms = [];

  function introBlock(p) {
    var i = p.intro;
    var out = h('div', { class: 'intro' });
    if (p.foundations && p.foundations.length && FOUND.length) {
      var names = {};
      FOUND.forEach(function (f) { names[f.id] = f.title; });
      out.appendChild(h('div', { class: 'prereq' },
        h('b', null, 'Completely new to this? '), 'Read these short basics first (2 minutes each): ',
        p.foundations.map(function (id, k) {
          return [k ? ', ' : '', h('a', { href: '#basics/' + id }, names[id] || id)];
        })));
    }
    (i.story || []).forEach(function (t) { out.appendChild(h('p', { class: 'lead' }, t)); });
    if (i.analogy) out.appendChild(h('div', { class: 'analogy' }, h('h3', null, i.analogy.title), h('p', null, i.analogy.text)));
    if (i.why) out.appendChild(h('p', null, h('b', null, 'Why it matters: '), i.why));
    return out;
  }

  function basicsBlock(p) {
    return h('div', null,
      h('p', { class: 'muted' }, 'Read these once. After that, any ', h('span', { class: 'term demo' }, 'underlined word'), ' on this page shows its meaning when you hover over it or tap it.'),
      h('div', { class: 'words' }, p.basics.map(function (b) {
        return h('div', { class: 'word' }, h('b', null, b.t), h('p', null, b.d), b.ex ? h('p', { class: 'ex' }, h('span', null, 'Example: '), b.ex) : null);
      })));
  }

  function termList(basics) {
    var list = [];
    basics.forEach(function (b) {
      if (b.t.indexOf(',') >= 0) return;
      b.t.split(' / ').forEach(function (v) {
        v = v.trim();
        if (v.length >= 3) list.push({ v: v, def: b.d });
      });
    });
    list.sort(function (a, b) { return b.v.length - a.v.length; });
    return list;
  }
  var SKIP = /^(H1|H2|H3|H4|BUTTON|A|CODE|SUMMARY|SCRIPT|TEXTAREA|SELECT|OPTION|LABEL|INPUT|TH|svg)$/i;
  function linkTerms(root, basics) {
    currentTerms = termList(basics);
    linkIn(root);
  }
  function setTerms(basics) { currentTerms = termList(basics); }
  function linkIn(root) {
    if (!currentTerms.length) return;
    var esc = currentTerms.map(function (t) { return t.v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); });
    var re = new RegExp('(^|[^A-Za-z0-9])(' + esc.join('|') + ')(?![A-Za-z0-9])', 'i');
    var defs = {};
    currentTerms.forEach(function (t) { defs[t.v.toLowerCase()] = t.def; });
    // one highlight per term per section, so the page doesn't turn into a sea of underlines
    var scopes = root.matches && root.matches('section.blk') ? [root] : root.querySelectorAll('section.blk');
    if (!scopes.length) scopes = [root];
    Array.prototype.forEach.call(scopes, function (scope) {
      if (scope.id === 's-words' || scope.id === 's-sim') return;
      var used = {};
      Array.prototype.forEach.call(scope.querySelectorAll('.term'), function (t) { used[t.getAttribute('data-k')] = 1; });
      var walker = document.createTreeWalker(scope, NodeFilter.SHOW_TEXT, {
        acceptNode: function (n) {
          for (var e = n.parentNode; e && e !== scope; e = e.parentNode) {
            if (SKIP.test(e.tagName) || (e.classList && (e.classList.contains('term') || e.classList.contains('sim') || e.classList.contains('mono') || e.classList.contains('chip') || e.classList.contains('anode')))) return NodeFilter.FILTER_REJECT;
          }
          return NodeFilter.FILTER_ACCEPT;
        }
      });
      var nodes = [];
      while (walker.nextNode()) nodes.push(walker.currentNode);
      var reG = new RegExp(re.source, 'gi');
      nodes.forEach(function (node) {
        while (node) {
          var text = node.nodeValue, m, hit = null;
          reG.lastIndex = 0;
          while ((m = reG.exec(text))) {
            var start = m.index + m[1].length;
            if (!used[m[2].toLowerCase()]) { hit = { start: start, word: m[2] }; break; }
            reG.lastIndex = start + m[2].length;
          }
          if (!hit) break;
          var k = hit.word.toLowerCase();
          used[k] = 1;
          var mid = node.splitText(hit.start);
          var rest = mid.splitText(hit.word.length);
          mid.parentNode.replaceChild(h('span', { class: 'term', tabindex: '0', 'data-k': k, 'data-def': defs[k] || '' }, hit.word), mid);
          node = rest;
        }
      });
    });
  }

  // one floating definition box for the whole page
  var tip = h('div', { class: 'tip', role: 'tooltip', id: 'tip', hidden: true });
  document.body.appendChild(tip);
  function showTip(t) {
    tip.textContent = t.getAttribute('data-def');
    tip.hidden = false;
    var r = t.getBoundingClientRect(), w = Math.min(320, window.innerWidth - 16);
    tip.style.width = w + 'px';
    var left = Math.max(8, Math.min(r.left, window.innerWidth - w - 8));
    tip.style.left = left + 'px';
    var below = r.bottom + 6, th = tip.offsetHeight;
    tip.style.top = (below + th > window.innerHeight - 8 ? Math.max(8, r.top - th - 6) : below) + 'px';
    t.setAttribute('aria-describedby', 'tip');
  }
  function hideTip() { tip.hidden = true; }
  function termOf(e) { var t = e.target; return t && t.closest ? t.closest('.term[data-def]') : null; }
  document.addEventListener('mouseover', function (e) { var t = termOf(e); if (t && t.getAttribute('data-def')) showTip(t); });
  document.addEventListener('mouseout', function (e) { if (termOf(e)) hideTip(); });
  document.addEventListener('focusin', function (e) { var t = termOf(e); if (t && t.getAttribute('data-def')) showTip(t); });
  document.addEventListener('focusout', function (e) { if (termOf(e)) hideTip(); });
  document.addEventListener('click', function (e) { var t = termOf(e); if (t && t.getAttribute('data-def')) { showTip(t); } else hideTip(); });
  window.addEventListener('scroll', hideTip, { passive: true });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hideTip(); });

  /* ---------- basics page ---------- */
  function renderBasics(focus) {
    app.appendChild(h('div', { class: 'hero' },
      h('p', null, h('a', { href: '#home' }, '← all projects')),
      h('h1', null, 'The basics, from zero'),
      h('p', null, 'Ten short explainers. Each has a one-line version, an everyday comparison, and a bit more detail. You don\'t need any computer science background.')));
    var list = h('div', { class: 'basics' });
    FOUND.forEach(function (f, i) {
      var d = h('details', { class: 'concept', id: 'b-' + f.id, open: focus ? f.id === focus : i === 0 },
        h('summary', null, String(i + 1).padStart(2, '0') + '  ' + f.title),
        h('div', { class: 'cbody' },
          h('p', { class: 'lead' }, f.plain),
          h('div', { class: 'analogy' }, h('h3', null, 'Think of it like this'), h('p', null, f.analogy)),
          h('div', { html: f.detail })));
      list.appendChild(d);
    });
    app.appendChild(list);
    app.appendChild(h('p', { style: 'margin-top:20px' }, 'Ready? ', h('a', { href: '#home' }, 'Pick a project'), '.'));
    if (focus) setTimeout(function () { var el = document.getElementById('b-' + focus); if (el) el.scrollIntoView({ block: 'start' }); }, 0);
  }

  function pitchBlock(p) {
    var which = 'short';
    var secs = { short: 30, long: 120 };
    var timerId = null, left = 0;
    var tabs = h('div', { class: 'tabs', role: 'tablist' });
    var textBox = h('div', { class: 'pitch-text' });
    var timerEl = h('span', { class: 'timer', 'aria-live': 'off' }, '');
    var practiceBtn = h('button', { type: 'button', class: 'btn' }, 'Practice out loud');
    var btnShort = h('button', { type: 'button', role: 'tab', 'aria-selected': 'true' }, '30 seconds');
    var btnLong = h('button', { type: 'button', role: 'tab', 'aria-selected': 'false' }, '2 minutes');
    tabs.appendChild(btnShort); tabs.appendChild(btnLong);

    function stop() { if (timerId) { clearInterval(timerId); timerId = null; } }
    function fill() {
      clear(textBox);
      if (which === 'short') textBox.appendChild(h('p', null, p.pitch.short));
      else (p.pitch.long || []).forEach(function (t) { textBox.appendChild(h('p', null, t)); });
    }
    function setTab(w) {
      which = w; stop(); timerEl.textContent = ''; practiceBtn.textContent = 'Practice out loud';
      btnShort.setAttribute('aria-selected', w === 'short'); btnLong.setAttribute('aria-selected', w === 'long');
      textBox.classList.remove('hidden'); fill();
    }
    btnShort.addEventListener('click', function () { setTab('short'); });
    btnLong.addEventListener('click', function () { setTab('long'); });
    practiceBtn.addEventListener('click', function () {
      if (timerId) { stop(); textBox.classList.remove('hidden'); practiceBtn.textContent = 'Practice out loud'; return; }
      left = secs[which]; textBox.classList.add('hidden'); practiceBtn.textContent = 'Stop and reveal';
      timerEl.textContent = left + 's';
      timerId = setInterval(function () {
        left -= 1; timerEl.textContent = Math.max(left, 0) + 's';
        if (left <= 0) { stop(); textBox.classList.remove('hidden'); practiceBtn.textContent = 'Practice out loud'; timerEl.textContent = 'Time. Compare with the text.'; }
      }, 1000);
    });
    fill();
    var prev = cleanup;
    cleanup = function () { stop(); if (prev) prev(); };
    return h('div', null, tabs, h('div', { class: 'row', style: 'margin-bottom:10px' }, practiceBtn, timerEl), textBox);
  }

  function archBlock(a) {
    var detail = h('div', { class: 'detail', 'aria-live': 'polite' }, h('p', { class: 'muted' }, 'Select a part to see what it does and which files hold it.'));
    var pressed = [];
    function show(n, btns) {
      clear(detail);
      detail.appendChild(h('h3', null, n.label));
      detail.appendChild(h('p', null, n.detail));
      if (n.files && n.files.length) detail.appendChild(h('p', { class: 'mono muted' }, n.files.join('   ·   ')));
      pressed.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); });
      pressed = btns; btns.forEach(function (b) { b.setAttribute('aria-pressed', 'true'); });
      linkIn(detail);
    }
    var byId = {};
    a.nodes.forEach(function (n) { byId[n.id] = n; });
    var svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    (a.edges || []).forEach(function (e) {
      var A = byId[e[0]], B = byId[e[1]]; if (!A || !B) return;
      var l = document.createElementNS(svgNS, 'line');
      l.setAttribute('x1', A.x); l.setAttribute('y1', A.y); l.setAttribute('x2', B.x); l.setAttribute('y2', B.y);
      svg.appendChild(l);
    });
    var canvas = h('div', { class: 'arch' }); canvas.appendChild(svg);
    var list = h('div', { class: 'alist' });
    a.nodes.forEach(function (n) {
      var cb = h('button', { type: 'button', class: 'anode k-' + n.kind, style: 'left:' + n.x + '%;top:' + n.y + '%', 'aria-pressed': 'false' }, n.label);
      var lb = h('button', { type: 'button', 'aria-pressed': 'false' }, n.label);
      cb.addEventListener('click', function () { show(n, [cb, lb]); });
      lb.addEventListener('click', function () { show(n, [cb, lb]); });
      canvas.appendChild(cb); list.appendChild(lb);
    });
    var legend = h('div', { class: 'legend' },
      h('span', null, 'solid border: main part'), h('span', null, 'dashed: supporting part'), h('span', { style: 'color:var(--link)' }, 'blue: machine learning'),
      h('span', { style: 'color:var(--warn)' }, 'amber: where data is kept'), h('span', { style: 'color:var(--good)' }, 'green: people or outside services'));
    return h('div', null, a.caption ? h('p', { class: 'muted' }, a.caption) : null, h('div', { class: 'arch-wrap' }, canvas, list, legend), detail);
  }

  function flowsBlock(flows) {
    var idx = 0, step = 0;
    var tabs = h('div', { class: 'flowtabs' });
    var body = h('div', null);
    function draw() {
      var f = flows[idx], s = f.steps[step];
      clear(body);
      var card = h('div', { class: 'step' },
        h('div', { class: 'n' }, 'Step ' + (step + 1) + ' of ' + f.steps.length),
        h('h3', null, s.t), h('p', null, s.b), s.f ? h('p', { class: 'mono muted' }, s.f) : null);
      var dots = h('div', { class: 'dots' }, f.steps.map(function (_, i) {
        return h('button', { type: 'button', class: i === step ? 'on' : (i < step ? 'done' : ''), 'aria-label': 'Go to step ' + (i + 1), onclick: function () { step = i; draw(); } });
      }));
      var nav = h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn', disabled: step === 0, onclick: function () { step = Math.max(0, step - 1); draw(); } }, '← Prev'),
        h('button', { type: 'button', class: 'btn primary', disabled: step === f.steps.length - 1, onclick: function () { step = Math.min(f.steps.length - 1, step + 1); draw(); } }, 'Next →'),
        h('span', { class: 'muted' }, 'Arrow keys work when this block is focused'));
      body.appendChild(card); body.appendChild(dots); body.appendChild(nav);
      linkIn(card);
      Array.prototype.forEach.call(tabs.children, function (b, i) { b.classList.toggle('primary', i === idx); });
    }
    flows.forEach(function (f, i) {
      tabs.appendChild(h('button', { type: 'button', class: 'btn', onclick: function () { idx = i; step = 0; draw(); } }, f.title));
    });
    var box = h('div', { tabindex: '0', 'aria-label': 'Flow stepper' }, tabs, body);
    box.addEventListener('keydown', function (e) {
      var f = flows[idx];
      if (e.key === 'ArrowRight') { step = Math.min(f.steps.length - 1, step + 1); draw(); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { step = Math.max(0, step - 1); draw(); e.preventDefault(); }
    });
    draw();
    return box;
  }

  function simBlock(p) {
    var fn = SIMS[p.sim];
    var wrap = h('div', null);
    if (fn.predict) {
      wrap.appendChild(h('details', { class: 'predict' },
        h('summary', null, 'Predict first: ' + fn.predict.q),
        h('p', { class: 'muted' }, 'Say your prediction out loud, then open this and try it in the model below.'),
        h('div', { class: 'ans' }, h('b', null, 'What happens: '), fn.predict.a)));
    }
    var box = h('div', { class: 'sim' });
    wrap.appendChild(box);
    try { fn(box); } catch (e) { box.appendChild(h('p', { class: 'muted' }, 'Simulator failed to load: ' + e.message)); }
    return wrap;
  }

  function conceptsBlock(p) {
    var out = h('div', null);
    p.concepts.forEach(function (c) {
      var d = h('details', { class: 'concept', id: 'c-' + c.id },
        h('summary', null, c.title),
        h('div', { class: 'cbody' },
          h('p', null, h('span', { class: 'say' }, c.say)),
          h('div', { html: c.body }),
          c.followups && c.followups.length ? h('div', { class: 'fups' }, c.followups.map(function (f) { return h('a', { href: '#p/' + p.id + '/drill', title: 'Practice follow-ups in the drill' }, f); })) : null));
      out.appendChild(d);
    });
    return out;
  }

  function decisionsBlock(ds) {
    var head = ['Choice', 'Why', 'Trade-off', 'Alternative'];
    var t = h('table', { class: 'resp' },
      h('thead', null, h('tr', null, head.map(function (x) { return h('th', null, x); }))),
      h('tbody', null, ds.map(function (d) {
        return h('tr', null,
          h('td', { 'data-h': head[0] }, h('b', null, d.choice)), h('td', { 'data-h': head[1] }, d.why),
          h('td', { 'data-h': head[2] }, d.tradeoff), h('td', { 'data-h': head[3] }, d.alt));
      })));
    return h('div', { class: 'tbl' }, t);
  }

  function numbersBlock(ns) {
    return h('div', { class: 'nums' }, ns.map(function (n) {
      return h('div', { class: 'num' }, h('b', null, n.v), h('span', null, n.l), h('small', null, n.s));
    }));
  }

  function weakBlock(ws) {
    return h('div', null, h('p', { class: 'muted' }, 'An interviewer who reads your repo will find these. Say them first, then say the fix.'),
      ws.map(function (w) {
        return h('div', { class: 'weak' }, h('h3', null, w.issue), h('div', { class: 'where' }, w.where), h('div', { class: 'how' }, h('b', null, 'How to answer: '), w.answer));
      }));
  }

  function corrBlock(cs) {
    return h('div', null, h('p', { class: 'muted' }, 'Claims in the project docs that the code does not back. Do not repeat the left column.'),
      cs.map(function (c) {
        return h('div', { class: 'twocol' },
          h('div', null, h('h4', null, 'Docs say'), h('p', null, c.claim)),
          h('div', null, h('h4', null, 'Code does'), h('p', null, c.reality)));
      }));
  }

  function roleBlock(r) {
    return h('div', null, h('p', null, h('b', null, r.summary)),
      h('ul', null, (r.items || []).map(function (i) { return h('li', null, i); })),
      r.caution ? h('div', { class: 'callout' }, h('b', null, 'Careful: '), r.caution) : null);
  }

  function drillEntry(p) {
    var c = { basic: 0, deep: 0, curveball: 0 };
    p.questions.forEach(function (q) { if (c[q.lvl] != null) c[q.lvl]++; });
    var out = h('div', null,
      h('p', null, p.questions.length + ' cards: ' + c.basic + ' basic, ' + c.deep + ' deep, ' + c.curveball + ' curveball. Answer out loud before revealing.'),
      h('a', { class: 'btn primary', href: '#p/' + p.id + '/drill', style: 'text-decoration:none' }, 'Start drill'));
    if (p.glossary && p.glossary.length) {
      out.appendChild(h('h3', { style: 'margin-top:22px' }, 'Glossary'));
      out.appendChild(h('dl', { class: 'gl' }, p.glossary.map(function (g) { return [h('dt', null, g[0]), h('dd', null, g[1])]; })));
    }
    return out;
  }

  /* ---------- drill ---------- */
  function renderDrill(pid, weakOnly) {
    var cards = pid ? cardsOf(PROJECTS[pid]) : allCards();
    var title = pid ? PROJECTS[pid].short + ' drill' : (weakOnly ? 'Weak cards drill' : 'Mixed drill');
    var level = 'all', queue = [], pos = 0, revealed = false, res = { got: 0, shaky: 0, missed: 0 }, missed = [];
    var root = h('div', { class: 'drill' });
    app.appendChild(root);

    function start() {
      queue = buildSession(cards, level, !!weakOnly); pos = 0; revealed = false; res = { got: 0, shaky: 0, missed: 0 }; missed = [];
      draw();
    }
    function levelBar() {
      return h('div', { class: 'row' }, ['all', 'basic', 'deep', 'curveball'].map(function (l) {
        return h('button', { type: 'button', class: 'btn' + (l === level ? ' primary' : ''), onclick: function () { level = l; start(); } }, l);
      }));
    }
    function draw() {
      clear(root);
      root.appendChild(h('p', null, h('a', { href: pid ? '#p/' + pid : '#home' }, '← back')));
      root.appendChild(h('h1', null, title));
      root.appendChild(levelBar());
      if (!queue.length) {
        root.appendChild(h('div', { class: 'dcard' }, h('p', null, weakOnly ? 'No weak cards due. Drill a project first, then come back.' : 'Nothing due or unseen at this level. Cards come back on a schedule, or choose another level.')));
        return;
      }
      if (pos >= queue.length) { done(); return; }
      var c = queue[pos], proj = PROJECTS[c.pid];
      root.appendChild(h('p', { class: 'progress' }, 'Card ' + (pos + 1) + ' of ' + queue.length));
      var card = h('div', { class: 'dcard' },
        h('div', { class: 'row' }, h('span', { class: 'lvl ' + c.lvl }, c.lvl), !pid ? h('span', { class: 'chip' }, proj.short) : null),
        h('p', { class: 'q' }, c.q));
      if (!revealed) {
        card.appendChild(h('p', { class: 'muted' }, 'Say your answer out loud, then reveal. ', h('span', { class: 'kbd' }, 'Space'), ' reveals.'));
        card.appendChild(h('button', { type: 'button', class: 'btn primary', onclick: function () { revealed = true; draw(); } }, 'Reveal'));
      } else {
        card.appendChild(h('div', { class: 'a' }, h('p', null, c.a)));
        card.appendChild(h('div', { class: 'row', style: 'margin-top:12px' },
          h('button', { type: 'button', class: 'btn good', onclick: function () { rate('got'); } }, 'Got it (1)'),
          h('button', { type: 'button', class: 'btn warn', onclick: function () { rate('shaky'); } }, 'Shaky (2)'),
          h('button', { type: 'button', class: 'btn bad', onclick: function () { rate('missed'); } }, 'Missed (3)')));
      }
      root.appendChild(card);
    }
    function rate(g) {
      var c = queue[pos];
      grade(c.id, g); res[g]++; if (g === 'missed') missed.push(c);
      if (pid) data.lastDrill[pid] = Date.now(); else data.lastDrill[c.pid] = Date.now();
      save();
      pos++; revealed = false; draw();
    }
    function done() {
      var box = h('div', { class: 'dcard' },
        h('h2', null, 'Session done'),
        h('p', null, res.got + ' got it, ' + res.shaky + ' shaky, ' + res.missed + ' missed.'));
      if (missed.length) {
        box.appendChild(h('h3', null, 'Missed'));
        box.appendChild(h('ul', null, missed.map(function (c) { return h('li', null, c.q); })));
      }
      box.appendChild(h('div', { class: 'row' },
        h('button', { type: 'button', class: 'btn primary', onclick: start }, 'Again'),
        h('a', { class: 'btn', href: '#home', style: 'text-decoration:none' }, 'Home')));
      root.appendChild(box);
    }
    function key(e) {
      if (e.target && /input|textarea|select/i.test(e.target.tagName)) return;
      if (pos >= queue.length) return;
      if (!revealed && (e.key === ' ' || e.key === 'Enter') && !(e.target && e.target.tagName === 'BUTTON')) { revealed = true; draw(); e.preventDefault(); }
      else if (revealed) {
        if (e.key === '1') rate('got'); else if (e.key === '2') rate('shaky'); else if (e.key === '3') rate('missed');
      }
    }
    document.addEventListener('keydown', key);
    cleanup = function () { document.removeEventListener('keydown', key); };
    start();
  }

  /* ---------- footer: theme, export / import ---------- */
  function renderFooter() {
    var foot = document.getElementById('foot');
    clear(foot);
    var ta = h('textarea', { class: 'io', id: 'io', 'aria-label': 'Progress data', style: 'display:none' });
    var msg = h('span', { class: 'muted' }, storageOk ? '' : 'Browser storage is blocked, so progress lasts only until you close this tab. Use Export to keep it.');
    foot.appendChild(h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn ghost', onclick: function () { ta.style.display = 'block'; ta.value = JSON.stringify(data); ta.select(); msg.textContent = 'Copy this text and keep it somewhere safe.'; } }, 'Export progress'),
      h('button', { type: 'button', class: 'btn ghost', onclick: function () { try { navigator.clipboard.writeText(JSON.stringify(data)); msg.textContent = 'Copied.'; } catch (e) { ta.style.display = 'block'; ta.value = JSON.stringify(data); ta.select(); msg.textContent = 'Copy blocked. Select the text and copy it yourself.'; } } }, 'Copy'),
      h('button', { type: 'button', class: 'btn ghost', onclick: function () {
        if (ta.style.display === 'none') { ta.style.display = 'block'; ta.value = ''; msg.textContent = 'Paste exported data here, then press Import again.'; return; }
        try { var p = JSON.parse(ta.value); if (!p || typeof p.cards !== 'object') throw new Error('bad'); data.cards = p.cards; data.lastDrill = p.lastDrill || {}; save(); msg.textContent = 'Imported.'; route(); }
        catch (e) { msg.textContent = 'That text is not valid progress data.'; }
      } }, 'Import progress'),
      msg));
    foot.appendChild(ta);
  }

  /* ---------- theme toggle ---------- */
  document.getElementById('theme-toggle').addEventListener('click', function () {
    var cur = document.documentElement.getAttribute('data-theme');
    var dark = cur ? cur === 'dark' : (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
    var next = dark ? 'light' : 'dark';
    document.documentElement.setAttribute('data-theme', next);
    try { localStorage.setItem('ihub.theme', next); } catch (e) {}
  });

  route();
})();
