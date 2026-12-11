/* SDN simulator: model of config/incident.py profiles + policy/model.py admission on one egress port,
   plus the Phase 1 QoS measurements and the access-switch failover timeline. */
window.SIMS = window.SIMS || {};
window.SIMS.sdn = function (root) {
  'use strict';
  // Copied from config/incident.py. Values are (floor, desired, max) in bits/sec.
  var PROFILES = {
    'normal': { dispatch: [1000000, 1000000, 2000000], medical: [1000000, 2000000, 8000000], video: [1000000, 6000000, 12000000], shelter: [500000, 1000000, 4000000], bulk: [100000, 500000, 30000000] },
    'evacuation': { dispatch: [1000000, 2000000, 4000000], medical: [1000000, 4000000, 8000000], video: [500000, 2000000, 4000000], shelter: [1000000, 4000000, 8000000], bulk: [100000, 250000, 1000000] },
    'search-and-rescue': { dispatch: [1000000, 2000000, 4000000], medical: [1000000, 2000000, 4000000], video: [2000000, 12000000, 18000000], shelter: [500000, 1000000, 2000000], bulk: [100000, 250000, 1000000] },
    'degraded': { dispatch: [500000, 1000000, 2000000], medical: [500000, 1000000, 2000000], video: [0, 0, 0], shelter: [250000, 500000, 1000000], bulk: [0, 0, 0] }
  };
  var ORDER = ['dispatch', 'medical', 'shelter', 'video', 'bulk']; // PRIORITY in incident.py
  var HEADROOM = 500000;
  var COLORS = { dispatch: '#1f4fbf', medical: '#2e7d4f', shelter: '#b26a00', video: '#7a4fbf', bulk: '#8a8f94' };
  var st = { part: 'qos', qos: true, cap: 50, profile: 'normal', special: true };

  function el(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === 'class') e.className = attrs[k]; else if (k === 'style') e.setAttribute('style', attrs[k]); else e.setAttribute(k, attrs[k]); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; if (Array.isArray(c)) c.forEach(function (x) { e.appendChild(x.nodeType ? x : document.createTextNode(x)); }); else e.appendChild(c.nodeType ? c : document.createTextNode(c)); }
    return e;
  }
  function mb(v) { return (Math.round(v / 1e4) / 100) + ' Mbps'; }

  var tabs = el('div', { class: 'row', style: 'margin-bottom:12px' }), body = el('div');
  root.appendChild(el('p', { class: 'simnote' }, 'Models of the real code. Profile tuples are copied from config/incident.py. Admission follows policy/model.py for a single egress port. QoS-on numbers are measured values from HANDOFF.md.'));
  root.appendChild(tabs); root.appendChild(body);

  function drawTabs() {
    while (tabs.firstChild) tabs.removeChild(tabs.firstChild);
    [['qos', 'A. QoS under contention'], ['adm', 'B. Admission on one port'], ['fail', 'C. Failover timeline']].forEach(function (t) {
      var b = el('button', { type: 'button', class: 'btn' + (st.part === t[0] ? ' primary' : '') }, t[1]);
      b.addEventListener('click', function () { st.part = t[0]; draw(); });
      tabs.appendChild(b);
    });
  }

  function hbar(label, frac, text) {
    var bar = el('div', { class: 'hbar' }, el('i', { style: 'width:' + Math.max(1, Math.min(100, frac * 100)) + '%' }), el('span', null, text));
    return el('div', null, el('div', { class: 'simnote' }, label), bar);
  }

  function partQos() {
    var d = el('div');
    var b = el('button', { type: 'button', class: 'btn' + (st.qos ? ' primary' : '') }, st.qos ? 'QoS on (queues + admission)' : 'QoS off (best effort)');
    b.addEventListener('click', function () { st.qos = !st.qos; draw(); });
    d.appendChild(el('div', { class: 'row', style: 'margin-bottom:10px' }, b, el('span', { class: 'muted' }, 'Two 35 Mbps streams into one 50 Mbps port (s2-eth4).')));
    if (st.qos) {
      d.appendChild(hbar('Protected stream (queue 0: min 40 / max 50 Mbps)', 36.65 / 50, '36.6 Mbps  |  p95 RTT 30.3-31.4 ms'));
      d.appendChild(hbar('Bulk stream (queue 1: min 1 / max 5 Mbps)', 3.735 / 50, '3.73 Mbps  |  p95 RTT 359-368 ms'));
      d.appendChild(el('p', { class: 'simnote' }, 'Measured (HANDOFF.md, legacy Phase 1 run). Bulk RTT is high because its offered 35 Mbps queues behind a 5 Mbps ceiling.'));
    } else {
      d.appendChild(hbar('Stream 1', 0.5, '~25 Mbps (illustrative)'));
      d.appendChild(hbar('Stream 2', 0.5, '~25 Mbps (illustrative)'));
      d.appendChild(el('p', { class: 'simnote' }, 'Illustrative only: there is no saved best-effort baseline in the repo. Without queues both flows share the port and both queue behind each other.'));
    }
    return d;
  }

  function admit() {
    var prof = JSON.parse(JSON.stringify(PROFILES[st.profile]));
    if (st.special && st.profile === 'normal') prof.bulk = [38000000, 38000000, 50000000];
    var capBps = st.cap * 1e6, used = 0, rows = [];
    ORDER.forEach(function (name) {
      var t = prof[name], floor = t[0], desired = t[1], max = t[2], status, alloc = 0;
      if (!desired) { status = 'rejected'; }
      else {
        var avail = capBps - HEADROOM - used;
        alloc = Math.max(0, Math.min(desired, avail));
        if (alloc >= floor) { status = alloc === desired ? 'admitted' : 'reduced'; used += alloc; }
        else { status = 'rejected'; alloc = 0; }
      }
      rows.push({ name: name, floor: floor, desired: desired, max: max, alloc: alloc, status: status });
    });
    return { rows: rows, used: used, cap: capBps };
  }

  function partAdm() {
    var d = el('div');
    var p = el('select', { 'aria-label': 'Profile' });
    Object.keys(PROFILES).forEach(function (k) { var o = el('option', { value: k }, k); if (k === st.profile) o.selected = true; p.appendChild(o); });
    p.addEventListener('change', function () { st.profile = p.value; draw(); });
    var r = el('input', { type: 'range', min: 10, max: 100, step: 1, value: st.cap, 'aria-label': 'Port capacity in Mbps' });
    var rv = el('span', { class: 'mono' }, st.cap + ' Mbps');
    r.addEventListener('input', function () { st.cap = +r.value; rv.textContent = st.cap + ' Mbps'; drawResult(); });
    var c = el('input', { type: 'checkbox' }); c.checked = st.special;
    c.addEventListener('change', function () { st.special = c.checked; drawResult(); });
    d.appendChild(el('div', { class: 'ctl' }, el('label', null, 'Profile', p), el('label', null, 'Port capacity', r, rv), el('label', null, 'Demo 1 bulk reservation 38 Mbps (normal only)', c)));
    var out = el('div'); d.appendChild(out);
    function drawResult() {
      while (out.firstChild) out.removeChild(out.firstChild);
      var a = admit(), stack = el('div', { class: 'stack' });
      a.rows.forEach(function (x) { if (x.alloc) stack.appendChild(el('i', { style: 'width:' + (x.alloc / a.cap * 100) + '%;background:' + COLORS[x.name], title: x.name })); });
      stack.appendChild(el('i', { style: 'width:' + (HEADROOM / a.cap * 100) + '%;background:#d4a017', title: 'headroom' }));
      out.appendChild(el('p', { class: 'simnote' }, 'Reserved minimums on one egress port: ' + mb(a.used) + ' + 0.5 Mbps headroom of ' + st.cap + ' Mbps. Unreserved: ' + mb(a.cap - a.used - HEADROOM) + '.'));
      out.appendChild(stack);
      var head = ['service', 'floor', 'desired', 'max', 'allocated', 'status'];
      out.appendChild(el('div', { class: 'tbl' }, el('table', null,
        el('thead', null, el('tr', null, head.map(function (h) { return el('th', null, h); }))),
        el('tbody', null, a.rows.map(function (x) {
          var cls = x.status === 'admitted' ? 'ok' : (x.status === 'reduced' ? 'mid' : 'no');
          return el('tr', null, el('td', null, el('b', { style: 'color:' + COLORS[x.name] }, x.name)), el('td', null, mb(x.floor)), el('td', null, mb(x.desired)), el('td', null, mb(x.max)), el('td', null, x.alloc ? mb(x.alloc) : '-'), el('td', null, el('span', { class: 'pill ' + cls }, x.status)));
        })))));
      out.appendChild(el('p', { class: 'simnote' }, 'Admission order is dispatch, medical, shelter, video, bulk. allocation = min(desired, capacity - headroom - already reserved). Admitted if allocation >= floor. Reduced if below desired. Rejected if below floor or the profile disables the class. Real code does this per egress port along each candidate path, in both directions.'));
    }
    drawResult();
    return d;
  }

  function partFail() {
    var d = el('div');
    var steps = [
      ['t = 0', 'acc1 dies. The host\'s eth0 loses carrier.'],
      ['<= 100 ms', 'Linux bond (miimon 100, active-backup) switches to eth1 on acc2. Same IP and MAC.'],
      ['controller', 'PortStatus / disconnect event: acc1 leaves the online set. Traffic seen on acc2 is accepted because that port is a configured attachment of the host.'],
      ['reconcile()', 'BFS recomputes paths. Only changed rules are installed, downstream switches first.'],
      ['probe', 'Health probe on the reserved UDP port completes over the new path. Measured: 0.74-1.05 s after the fault (access switch / uplink).']
    ];
    var list = el('div', { class: 'tl' });
    var rows = steps.map(function (s) { var r = el('div', null, el('b', { class: 'mono' }, s[0] + '  '), s[1]); list.appendChild(r); return r; });
    var timers = [];
    var go = el('button', { type: 'button', class: 'btn bad' }, 'Kill acc1');
    go.addEventListener('click', function () {
      timers.forEach(clearTimeout); timers = [];
      rows.forEach(function (r) { r.classList.remove('on'); });
      rows.forEach(function (r, i) { timers.push(setTimeout(function () { r.classList.add('on'); }, i * 700)); });
    });
    d.appendChild(el('div', { class: 'row', style: 'margin-bottom:10px' }, go, el('span', { class: 'muted' }, 'Animation is sped up. Measured ranges: access/uplink 0.74-1.05 s, aggregation 1.13-1.40 s, backbone link ~0.80 s (first successful recovery probe, not first packet).')));
    d.appendChild(list);
    return d;
  }

  function draw() {
    drawTabs();
    while (body.firstChild) body.removeChild(body.firstChild);
    body.appendChild(st.part === 'qos' ? partQos() : (st.part === 'adm' ? partAdm() : partFail()));
  }
  draw();
};
window.SIMS.sdn.predict = {
  q: 'Under the normal profile, bulk holds a 38 Mbps reservation on a 50 Mbps port while medical is guaranteed only 2 Mbps. What happens to a 16 Mbps medical workload when bulk starts, and what does evacuation change?',
  a: 'Medical only has a 2 Mbps guarantee, and bulk holds 38 Mbps, so roughly 9.5 Mbps stays unreserved and the urgent workload cannot fit. Measured in demo 1: on-time delivery fell from 100% to 69.3%. Evacuation removes the special bulk reservation and caps bulk at 1 Mbps, and on-time delivery returned to 100% with the same workload processes. Try it in tab B: normal with the checkbox on, then evacuation.'
};
