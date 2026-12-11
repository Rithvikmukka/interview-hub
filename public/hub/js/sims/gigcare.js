/* GigCare simulator: model of routes/fraud.js (/auto-create), ml fraud_service/rules_engine.py and trust_calculator.py. */
window.SIMS = window.SIMS || {};
window.SIMS.gigcare = function (root) {
  'use strict';
  var TIERS = { SEED: 600, STANDARD: 1200, PREMIUM: 1800 };
  var TRIGGERS = [
    { v: 'HEAVY_RAIN', l: 'HEAVY_RAIN (severity 1.3)', sev: 1.3 },
    { v: 'EXTREME_HEAT', l: 'EXTREME_HEAT (severity 1.0)', sev: 1.0 },
    { v: 'AQI300', l: 'POOR_AQI 300-399 (severity 1.0)', sev: 1.0 },
    { v: 'AQI400', l: 'POOR_AQI 400+ (severity 1.5)', sev: 1.5 },
    { v: 'CURFEW', l: 'CURFEW (admin path, 1.4)', sev: 1.4 },
    { v: 'APP_OUTAGE', l: 'APP_OUTAGE (admin path, 1.2)', sev: 1.2 }
  ];
  var DAILY_CAP = 3600;
  var ORDER = { APPROVED: 0, PARTIAL: 1, FLAGGED: 2, DENIED: 3 };
  function stronger(a, b) { return ORDER[a] >= ORDER[b] ? a : b; }
  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  var BENIGN = {
    income: 650, tier: 'STANDARD', trigger: 'HEAVY_RAIN', hours: 3, peak: true, paid: 0,
    speed: 22, gpsSpeed: 15, accel: 8.3, zoneOff: 0.2, shared: 1, secs: 180,
    cross: false, rooted: false, c1h: 0, cities: 1, zones: 1, risk: 0, ring: 1, p: 0.05, anomalous: false
  };
  var s = JSON.parse(JSON.stringify(BENIGN));

  function compute() {
    var out = { stages: [] };
    var trig = TRIGGERS.filter(function (t) { return t.v === s.trigger; })[0];
    var hours = clamp(s.hours, 0.5, 8), sev = clamp(trig.sev, 0.6, 2), peak = clamp(s.peak ? 1.2 : 1.0, 0.75, 1.5);
    var raw = Math.round((s.income / 8) * hours * sev * peak);
    var cap = TIERS[s.tier], remaining = Math.max(0, DAILY_CAP - s.paid);
    var fin = Math.min(raw, cap, remaining);
    out.raw = raw; out.fin = fin;
    out.stages.push({ n: 1, name: 'Payout formula', st: 'ok',
      txt: '(' + s.income + ' / 8) x ' + hours + ' h x ' + sev + ' x ' + peak + ' = ' + raw + '. min(raw ' + raw + ', tier cap ' + cap + ', daily remaining ' + remaining + ') = ' + fin });

    // hard rules (rules_engine.py); every block becomes DENIED in trust_calculator
    var rule = null;
    if (s.speed > 150) rule = 'Teleport: implied speed ' + s.speed + ' km/h > 150';
    else if (s.gpsSpeed > 10 && s.accel < 0.3) rule = 'Sensor mismatch: GPS moving (' + s.gpsSpeed + ' km/h) but accelerometer ' + s.accel + ' < 0.3';
    else if (s.zoneOff > 2.0) rule = 'GPS outside claimed zone by ' + s.zoneOff + ' km (> 2)';
    else if (s.shared >= 5) rule = 'Device fingerprint linked to ' + s.shared + ' accounts (>= 5)';
    else if (s.rooted && s.zoneOff > 1.0) rule = 'Rooted device with GPS mismatch (zone offset used as proxy for cell offset)';
    else if (s.secs < 30) rule = 'Claim submitted too fast after trigger (' + s.secs + ' s < 30). Intended as FLAG, but becomes DENIED';
    else if (s.cross) rule = 'Cross-city claim. Intended as FLAG, but becomes DENIED';
    if (rule) {
      out.stages.push({ n: 2, name: 'Hard rules', st: 'no', txt: rule });
      out.stages.push({ n: 3, name: 'Fraud ring graph', st: 'skip', txt: 'not reached' });
      out.stages.push({ n: 4, name: 'XGBoost + IsolationForest', st: 'skip', txt: 'not reached' });
      out.action = 'DENIED'; out.trust = 0; out.decidedBy = 'rules engine (fraud service)';
    } else {
      out.stages.push({ n: 2, name: 'Hard rules', st: 'ok', txt: 'No rule fired' });
      if (s.ring >= 8) {
        out.stages.push({ n: 3, name: 'Fraud ring graph', st: 'no', txt: 'Connected component of ' + s.ring + ' workers (>= 8) -> DENIED' });
        out.stages.push({ n: 4, name: 'XGBoost + IsolationForest', st: 'skip', txt: 'not reached' });
        out.action = 'DENIED'; out.trust = 0; out.decidedBy = 'fraud-ring graph (fraud service)';
      } else {
        out.stages.push({ n: 3, name: 'Fraud ring graph', st: 'ok', txt: 'Component of ' + s.ring + ' worker(s), below the 8-worker block threshold' });
        var trust = 1 - s.p, note = '';
        if (s.anomalous && trust > 0.35 && trust < 0.70) { trust = Math.min(trust, 0.55); note = ' IsolationForest says anomalous and trust was in (0.35, 0.70), so trust is capped at 0.55.'; }
        var act = trust > 0.85 ? 'APPROVED' : (trust >= 0.60 ? 'PARTIAL' : 'FLAGGED');
        out.stages.push({ n: 4, name: 'XGBoost + IsolationForest', st: act === 'APPROVED' ? 'ok' : 'mid', txt: 'trust = 1 - p(fraud ' + s.p + ') = ' + trust.toFixed(3) + '.' + note + ' > 0.85 APPROVED, >= 0.60 PARTIAL, else FLAGGED -> ' + act });
        out.action = act; out.trust = trust; out.decidedBy = 'XGBoost trust band (fraud service)';
      }
    }

    // API escalations (fraud.js); only ever make it stricter
    var esc = [], action = out.action;
    if (s.c1h >= 3) { action = stronger(action, 'FLAGGED'); esc.push('>= 3 claims in 1 h -> at least FLAGGED'); }
    if (s.cities >= 2 || s.zones >= 3) { action = stronger(action, 'FLAGGED'); esc.push('>= 2 cities or >= 3 zones in 24 h -> at least FLAGGED'); }
    if (s.risk >= 0.85 || s.shared >= 8) { action = stronger(action, 'DENIED'); esc.push('reputation risk >= 0.85 or device shared by >= 8 -> DENIED'); }
    if (raw > remaining) { action = stronger(action, 'PARTIAL'); esc.push('daily cap reached (raw ' + raw + ' > remaining ' + remaining + ') -> at least PARTIAL'); }
    out.stages.push({ n: 5, name: 'API escalation', st: esc.length ? (action === 'DENIED' ? 'no' : 'mid') : 'ok', txt: esc.length ? esc.join('; ') : 'No escalation' });
    if (action !== out.action) out.decidedBy = 'API escalation (fraud.js strongerAction)';
    out.final = action;
    var pays = action === 'APPROVED' && fin > 0;
    out.stages.push({ n: 6, name: 'Payout', st: pays ? 'ok' : 'mid', txt: pays ? 'APPROVED: Razorpay UPI payout of Rs ' + fin + ' (simulated if no keys)' : 'Only APPROVED claims trigger a payout. ' + action + ' waits for review or is rejected.' });
    out.pay = pays ? fin : 0;
    return out;
  }

  function el(tag, attrs) {
    var e = document.createElement(tag);
    if (attrs) for (var k in attrs) { if (k === 'class') e.className = attrs[k]; else e.setAttribute(k, attrs[k]); }
    for (var i = 2; i < arguments.length; i++) { var c = arguments[i]; if (c == null) continue; e.appendChild(c.nodeType ? c : document.createTextNode(c)); }
    return e;
  }
  function num(label, key, min, max, step) {
    var i = el('input', { type: 'number', min: min, max: max, step: step || 1, value: s[key], id: 'gc-' + key });
    i.addEventListener('input', function () { var v = parseFloat(i.value); s[key] = isNaN(v) ? 0 : v; refresh(); });
    return el('label', null, label, i);
  }
  function chk(label, key) {
    var i = el('input', { type: 'checkbox', id: 'gc-' + key }); i.checked = !!s[key];
    i.addEventListener('change', function () { s[key] = i.checked; refresh(); });
    return el('label', null, label, i);
  }
  function sel(label, key, opts) {
    var x = el('select', { id: 'gc-' + key });
    opts.forEach(function (o) { var op = el('option', { value: o.v }, o.l); if (o.v === s[key]) op.selected = true; x.appendChild(op); });
    x.addEventListener('change', function () { s[key] = x.value; refresh(); });
    return el('label', null, label, x);
  }

  var form = el('div'), result = el('div');
  root.appendChild(el('p', { class: 'simnote' }, 'Model of routes/fraud.js /auto-create and the fraud service (rules_engine.py, trust_calculator.py). Thresholds and formula are the real ones. The model probability is a slider because the real value comes from XGBoost.'));
  root.appendChild(form); root.appendChild(result);

  function build() {
    while (form.firstChild) form.removeChild(form.firstChild);
    form.appendChild(el('div', { class: 'row', style: 'margin-bottom:8px' },
      (function () { var b = el('button', { type: 'button', class: 'btn' }, 'Worked example (Rs 640/day, 3 h rain, evening)'); b.addEventListener('click', function () { s = JSON.parse(JSON.stringify(BENIGN)); s.income = 640; build(); refresh(); }); return b; })(),
      (function () { var b = el('button', { type: 'button', class: 'btn' }, 'Fake GPS (25 km/h, still phone)'); b.addEventListener('click', function () { s = JSON.parse(JSON.stringify(BENIGN)); s.gpsSpeed = 25; s.accel = 0.1; build(); refresh(); }); return b; })(),
      (function () { var b = el('button', { type: 'button', class: 'btn' }, 'Reset'); b.addEventListener('click', function () { s = JSON.parse(JSON.stringify(BENIGN)); build(); refresh(); }); return b; })()));
    form.appendChild(el('h3', null, 'Policy and event'));
    form.appendChild(el('div', { class: 'ctl' },
      num('Avg daily income (Rs)', 'income', 0, 5000, 10),
      sel('Tier', 'tier', [{ v: 'SEED', l: 'SEED (cap 600)' }, { v: 'STANDARD', l: 'STANDARD (cap 1200)' }, { v: 'PREMIUM', l: 'PREMIUM (cap 1800)' }]),
      sel('Trigger', 'trigger', TRIGGERS.map(function (t) { return { v: t.v, l: t.l }; })),
      num('Disruption hours', 'hours', 0.5, 8, 0.5), chk('Evening peak (x1.2)', 'peak'), num('Already paid today (Rs)', 'paid', 0, 10000, 100)));
    form.appendChild(el('h3', null, 'Fraud signals'));
    form.appendChild(el('div', { class: 'ctl' },
      num('Implied speed (km/h)', 'speed', 0, 400, 5), num('GPS speed (km/h)', 'gpsSpeed', 0, 200, 5), num('Accelerometer mag', 'accel', 0, 20, 0.1),
      num('GPS zone offset (km)', 'zoneOff', 0, 10, 0.1), num('Accounts sharing device', 'shared', 1, 20, 1), num('Seconds since trigger', 'secs', 0, 3600, 10),
      chk('Cross-city claim', 'cross'), chk('Rooted device', 'rooted'), num('Workers in linked ring', 'ring', 1, 30, 1)));
    form.appendChild(el('h3', null, 'Model and API context'));
    form.appendChild(el('div', { class: 'ctl' },
      num('XGBoost p(fraud) 0-1', 'p', 0, 1, 0.01), chk('IsolationForest: anomalous', 'anomalous'),
      num('Claims last 1 h', 'c1h', 0, 10, 1), num('Distinct cities 24 h', 'cities', 0, 5, 1), num('Distinct zones 24 h', 'zones', 0, 6, 1), num('Reputation risk 0-1', 'risk', 0, 1, 0.05)));
  }

  function refresh() {
    var o = compute();
    while (result.firstChild) result.removeChild(result.firstChild);
    var cls = o.final === 'APPROVED' ? 'ok' : (o.final === 'DENIED' ? 'no' : 'mid');
    result.appendChild(el('div', { class: 'row', style: 'margin:14px 0 8px' },
      el('span', { class: 'pill ' + cls }, o.final),
      el('span', { class: 'bigamt' }, 'Rs ' + o.pay),
      el('span', { class: 'muted' }, 'decided by: ' + o.decidedBy)));
    var pipe = el('div', { class: 'pipe' });
    o.stages.forEach(function (st) {
      pipe.appendChild(el('div', { class: 'pstage ' + st.st },
        el('b', { class: 'mono' }, String(st.n)), el('b', null, st.name), el('span', null, st.txt)));
    });
    result.appendChild(pipe);
  }
  build(); refresh();
};
window.SIMS.gigcare.predict = {
  q: 'A worker\'s phone reports GPS moving at 25 km/h but the accelerometer reads 0.1. What does the system decide, and which layer decides it?',
  a: 'DENIED, by the hard rules in the fraud service (rules_engine.py): GPS speed above 10 with accelerometer below 0.3 is the fake-GPS signature. The model is never consulted. Use the "Fake GPS" button to see it.'
};
