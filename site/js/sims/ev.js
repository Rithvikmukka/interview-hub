/* EV simulator: model of internal/hashing.go + replication.go + recovery.go.
   Constants from the real code: N=3, W=2, R=2. Down nodes STAY on the ring (as in the real code). */
window.SIMS = window.SIMS || {};
window.SIMS.ev = function (root) {
  'use strict';
  var N = 3, W = 2, R = 2;
  var SLOTS = [];
  ['A', 'B', 'C'].forEach(function (s) { for (var i = 1; i <= 3; i++) SLOTS.push('Station' + s + '-Slot' + i); });

  function fnv(str) { // FNV-1a 32-bit. The real code uses SHA-256 (first 8 bytes).
    var x = 0x811c9dc5;
    for (var i = 0; i < str.length; i++) { x ^= str.charCodeAt(i); x = Math.imul(x, 0x01000193) >>> 0; }
    // murmur3 finalizer so similar strings spread over the whole ring (SHA-256 does this in the real code)
    x ^= x >>> 16; x = Math.imul(x, 0x85ebca6b) >>> 0; x ^= x >>> 13; x = Math.imul(x, 0xc2b2ae35) >>> 0; x ^= x >>> 16;
    return x >>> 0;
  }
  function freshSlots() { var o = {}; SLOTS.forEach(function (k) { o[k] = { status: 'FREE', vehicle: '', version: 0 }; }); return o; }

  var nodes, logLines, selSlot, selCoord, vehicle, lastNote;
  function reset() {
    nodes = [1, 2, 3].map(function (id) { return { id: id, up: true, slots: freshSlots() }; });
    logLines = []; selSlot = SLOTS[0]; selCoord = 1; vehicle = 'EV101'; lastNote = '';
    log('cluster started: 3 nodes, N=3 W=2 R=2', 'g');
  }
  function log(t, c) { logLines.push({ t: t, c: c || '' }); if (logLines.length > 200) logLines.shift(); }
  function node(id) { return nodes.filter(function (n) { return n.id === id; })[0]; }
  function tokenOf(n) { return fnv('member:node' + n.id); }
  function ring() { return nodes.slice().sort(function (a, b) { return tokenOf(a) - tokenOf(b); }); }
  function replicasFor(key) {
    var r = ring(), k = fnv('key:' + key), idx = 0;
    for (var i = 0; i < r.length; i++) { if (tokenOf(r[i]) >= k) { idx = i; break; } if (i === r.length - 1) idx = 0; }
    var n = Math.min(N, r.length), out = [];
    for (var j = 0; j < n; j++) out.push(r[(idx + j) % r.length]);
    return out;
  }
  function apply(target, key, slot) { // ApplyIfNewer: incoming.version >= local.version
    var cur = target.slots[key];
    if (slot.version >= cur.version) { target.slots[key] = { status: slot.status, vehicle: slot.vehicle, version: slot.version }; return true; }
    return false;
  }

  function write(kind, key, veh, coordId) {
    var coord = node(coordId), reps = replicasFor(key), primary = reps[0];
    var tag = kind === 'reserve' ? 'RESERVE' : 'RELEASE';
    if (!coord.up) { log('[client] ' + tag + ' via Node' + coordId + ': connection refused (node is down)', 'e'); return { code: 0 }; }
    log('[Phase5] Node' + coordId + ' ' + tag + ' ' + key + ' vehicle=' + veh + ' -> primary Node' + primary.id, '');
    if (!primary.up) { log('503 forward to primary failed: Node' + primary.id + ' is down but still on the ring, no failover', 'e'); return { code: 503 }; }
    var cur = primary.slots[key], next;
    if (kind === 'reserve') {
      if (cur.status === 'BOOKED') { log('409 slot already booked (by ' + cur.vehicle + ')', 'y'); return { code: 409 }; }
      next = { status: 'BOOKED', vehicle: veh, version: cur.version + 1 };
    } else {
      if (cur.status !== 'BOOKED' || cur.vehicle !== veh) { log('409 release rejected', 'y'); return { code: 409 }; }
      next = { status: 'FREE', vehicle: '', version: cur.version + 1 };
    }
    primary.slots[key] = next;
    var acks = 1;
    reps.slice(1).forEach(function (r) {
      if (r.up) { apply(r, key, next); acks++; log('  apply -> Node' + r.id + ' ok (version ' + next.version + ')', ''); }
      else log('  apply -> Node' + r.id + ' error: connection refused', 'e');
    });
    log('[Phase5] PRIMARY ' + tag + ' slot=' + key + ' version=' + next.version + ' acks=' + acks + '/' + reps.length + ' W=' + W, '');
    if (acks < W) {
      log('503 write quorum not satisfied (W=' + W + ' acks=' + acks + '). NOT rolled back: primary keeps ' + next.status + ' v' + next.version, 'e');
      lastNote = 'The client was told it failed, but the primary (and any acking replica) kept the new value. See Weak spots.';
      return { code: 503 };
    }
    log('200 ok ' + key + ' = ' + next.status + ' v' + next.version, 'g');
    return { code: 200 };
  }

  function read(key, coordId) {
    var coord = node(coordId), reps = replicasFor(key);
    if (!coord.up) { log('[client] READ via Node' + coordId + ': connection refused', 'e'); return; }
    var got = reps.filter(function (r) { return r.up; });
    if (got.length < R) { log('503 read quorum not satisfied (R=' + R + ' got=' + got.length + ')', 'e'); return; }
    var latest = got[0];
    got.forEach(function (r) { if (r.slots[key].version > latest.slots[key].version) latest = r; });
    var s = latest.slots[key];
    log('[Phase4] READ slot=' + key + ' R=' + R + ' satisfied got=' + got.length + ' latestVersion=' + s.version + ' latestFrom=Node' + latest.id, 'g');
    got.forEach(function (r) {
      if (r.slots[key].version < s.version) { log('[Phase4] read-repair slot=' + key + ' pushing version=' + s.version + ' to Node' + r.id + ' (had ' + r.slots[key].version + ')', 'y'); apply(r, key, s); }
    });
  }

  function restart(id) {
    var n = node(id);
    n.up = true; n.slots = freshSlots();
    log('Node' + id + ' restarted with empty state (all FREE, version 0)', 'y');
    SLOTS.forEach(function (key) {
      var reps = replicasFor(key);
      if (reps.indexOf(n) < 0) return;
      var others = reps.filter(function (r) { return r !== n && r.up; });
      var got = 1 + others.length, latest = n.slots[key];
      others.forEach(function (r) { if (r.slots[key].version > latest.version) latest = r.slots[key]; });
      if (got < R) { log('[Phase8] Recovery: slot=' + key + ' skipped (R=' + R + ' got=' + got + ')', 'e'); return; }
      if (latest.version > n.slots[key].version) { log('[Phase8] Recovery: slot=' + key + ' updated localVersion=0 -> ' + latest.version, 'g'); apply(n, key, latest); }
    });
  }

  function addNode() {
    if (nodes.length >= 6) return;
    var id = nodes.length + 1;
    nodes.push({ id: id, up: true, slots: freshSlots() });
    log('[Phase9] Node' + id + ' joined: membership now ' + nodes.length + ' nodes, ring recomputed', 'y');
    var n = node(id);
    SLOTS.forEach(function (key) {
      var reps = replicasFor(key);
      if (reps.indexOf(n) < 0) return;
      var latest = n.slots[key], got = 1;
      reps.forEach(function (r) { if (r !== n && r.up) { got++; if (r.slots[key].version > latest.version) latest = r.slots[key]; } });
      if (got >= R && latest.version > n.slots[key].version) { apply(n, key, latest); log('[Phase9] rebalance: Node' + id + ' pulled ' + key + ' v' + latest.version, 'g'); }
    });
    log('note: other nodes still hold keys they no longer own; the real code does not delete them', '');
  }

  /* ---------- view ---------- */
  var view = document.createElement('div');
  root.appendChild(view);

  function el(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), attrs[k]); else if (k === 'html') e.innerHTML = attrs[k]; else e.setAttribute(k, attrs[k]); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; if (Array.isArray(c)) c.forEach(function (x) { e.appendChild(x.nodeType ? x : document.createTextNode(x)); }); else e.appendChild(c.nodeType ? c : document.createTextNode(c)); }
    return e;
  }
  function select(label, opts, val, on) {
    var s = el('select', { 'aria-label': label });
    opts.forEach(function (o) { var op = el('option', { value: o.v }, o.l); if (String(o.v) === String(val)) op.selected = true; s.appendChild(op); });
    s.addEventListener('change', function () { on(s.value); });
    return el('label', null, label, s);
  }

  function ringSvg() {
    var NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '-30 0 300 240'); svg.setAttribute('class', 'ring'); svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'Hash ring with ' + nodes.length + ' nodes');
    function put(tag, a, text) { var e = document.createElementNS(NS, tag); for (var k in a) e.setAttribute(k, a[k]); if (text != null) e.textContent = text; svg.appendChild(e); return e; }
    put('circle', { cx: 120, cy: 120, r: 85, class: 'track' });
    function pt(tok, r) { var ang = (tok / 4294967296) * 2 * Math.PI - Math.PI / 2; return [120 + r * Math.cos(ang), 120 + r * Math.sin(ang)]; }
    var reps = replicasFor(selSlot), kp = pt(fnv('key:' + selSlot), 85);
    put('rect', { x: kp[0] - 5, y: kp[1] - 5, width: 10, height: 10, fill: '#f2c230', stroke: '#16181a', 'stroke-width': 2 });
    var kl = pt(fnv('key:' + selSlot), 62); put('text', { x: kl[0], y: kl[1], 'text-anchor': 'middle' }, 'key');
    nodes.forEach(function (n) {
      var p = pt(tokenOf(n), 85), role = reps.indexOf(n) === 0 ? 'primary' : (reps.indexOf(n) > 0 ? 'replica' : '');
      put('circle', { cx: p[0], cy: p[1], r: 11, fill: n.up ? (role === 'primary' ? '#f2c230' : '#ffffff') : '#b3261e', stroke: '#16181a', 'stroke-width': role ? 3 : 1.5 });
      put('text', { x: p[0], y: p[1] + 4, 'text-anchor': 'middle', style: 'fill:#16181a;font-weight:700' }, String(n.id));
      var lp = pt(tokenOf(n), 108);
      if (role) put('text', { x: lp[0], y: lp[1] + 4, 'text-anchor': 'middle' }, role);
    });
    return svg;
  }

  function slotTable() {
    var reps = replicasFor(selSlot);
    var rows = nodes.map(function (n) {
      var s = n.slots[selSlot], i = reps.indexOf(n);
      return el('tr', null,
        el('td', null, 'Node' + n.id),
        el('td', null, el('span', { class: 'pill ' + (n.up ? 'ok' : 'no') }, n.up ? 'up' : 'down')),
        el('td', null, i === 0 ? 'primary' : (i > 0 ? 'replica' : '-')),
        el('td', null, s.status), el('td', null, s.vehicle || '-'), el('td', null, 'v' + s.version));
    });
    return el('div', { class: 'tbl' }, el('table', null,
      el('thead', null, el('tr', null, ['node', 'state', 'role for key', 'status', 'vehicle', 'version'].map(function (x) { return el('th', null, x); }))),
      el('tbody', null, rows)));
  }

  function draw() {
    while (view.firstChild) view.removeChild(view.firstChild);
    view.appendChild(el('p', { class: 'simnote' }, 'Model of the real code (internal/hashing.go, replication.go, recovery.go). Constants N=3, W=2, R=2 are real. Hash is FNV-1a here, SHA-256 in Go, so exact positions differ. Down nodes stay on the ring, as in the real code.'));
    var ids = nodes.map(function (n) { return { v: n.id, l: 'Node' + n.id + (n.up ? '' : ' (down)') }; });
    view.appendChild(el('div', { class: 'ctl' },
      select('Slot', SLOTS.map(function (s) { return { v: s, l: s }; }), selSlot, function (v) { selSlot = v; draw(); }),
      select('Send request via', ids, selCoord, function (v) { selCoord = +v; draw(); }),
      el('label', null, 'Vehicle', (function () { var i = el('input', { type: 'text', value: vehicle, 'aria-label': 'Vehicle' }); i.addEventListener('input', function () { vehicle = i.value || 'EV'; }); return i; })())));
    view.appendChild(el('div', { class: 'row', style: 'margin-bottom:10px' },
      el('button', { type: 'button', class: 'btn primary', onclick: function () { lastNote = ''; write('reserve', selSlot, vehicle, selCoord); draw(); } }, 'Reserve'),
      el('button', { type: 'button', class: 'btn', onclick: function () { lastNote = ''; write('release', selSlot, vehicle, selCoord); draw(); } }, 'Release'),
      el('button', { type: 'button', class: 'btn', onclick: function () { lastNote = ''; read(selSlot, selCoord); draw(); } }, 'Read'),
      el('button', { type: 'button', class: 'btn', onclick: function () {
        lastNote = '';
        var other = nodes.filter(function (n) { return n.id !== selCoord; })[0].id;
        log('--- two concurrent reservations for ' + selSlot + ' via Node' + selCoord + ' and Node' + other + ' ---', 'y');
        write('reserve', selSlot, 'EV-A', selCoord); write('reserve', selSlot, 'EV-B', other); draw();
      } }, 'Concurrent reserve (two coordinators)'),
      el('button', { type: 'button', class: 'btn', onclick: addNode_ }, 'Add node'),
      el('button', { type: 'button', class: 'btn ghost', onclick: function () { reset(); draw(); } }, 'Reset')));
    view.appendChild(el('div', { class: 'row', style: 'margin-bottom:12px' },
      nodes.map(function (n) {
        return n.up
          ? el('button', { type: 'button', class: 'btn bad', onclick: function () { n.up = false; log('Node' + n.id + ' crashed (stays on the ring, state lost on restart)', 'e'); draw(); } }, 'Crash Node' + n.id)
          : el('button', { type: 'button', class: 'btn good', onclick: function () { restart(n.id); draw(); } }, 'Restart Node' + n.id);
      })));
    if (lastNote) view.appendChild(el('p', { class: 'callout' }, lastNote));
    var grid = el('div', { style: 'display:grid;grid-template-columns:minmax(0,300px) minmax(0,1fr);gap:16px;align-items:start' });
    grid.className = 'evgrid';
    grid.appendChild(ringSvg());
    var right = el('div', null, slotTable());
    grid.appendChild(right);
    view.appendChild(grid);
    var box = el('div', { class: 'log', role: 'log', 'aria-label': 'Event log' });
    logLines.forEach(function (l) { box.appendChild(el('div', { class: l.c }, l.t)); });
    view.appendChild(el('h3', null, 'Log'));
    view.appendChild(box);
    box.scrollTop = box.scrollHeight;
  }
  function addNode_() { addNode(); draw(); }

  // stack the ring above the table on narrow screens
  var st = document.createElement('style');
  st.textContent = '@media (max-width:700px){.evgrid{grid-template-columns:minmax(0,1fr)!important}}';
  root.appendChild(st);

  reset();
  draw();
};
window.SIMS.ev.predict = {
  q: 'The primary for a slot is down, and you reserve it through another node. What happens?',
  a: 'You get 503 "forward to primary failed". The receiving node still computes the dead node as primary, because failure detection marks it failed but never removes it from the ring, and there is no failover. In the model: pick a slot, crash its primary (the yellow node), then reserve via a different node.'
};
