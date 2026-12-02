/* SRVUZ OS flagship page. No external requests. Demos are simulated; the only server call is the B2B application (/api/b2b/apply, stores only, never sends). */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  function money(n) { return '$' + Math.round(n).toLocaleString('en-US'); }
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var motionOff = !!reduce;
  if (motionOff) root.classList.add('nomotion');

  /* ---------- attribution (client-side only) ---------- */
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'twclid', 'fbclid', 'gclid'];
  var ATTR = {};
  (function () {
    var q = new URLSearchParams(location.search), saved = {};
    try { saved = JSON.parse(localStorage.getItem('srvuz_attr_v1') || '{}') || {}; } catch (e) { saved = {}; }
    var found = false;
    KEYS.forEach(function (k) { var v = q.get(k); if (v) { saved[k] = v.slice(0, 120); found = true; } });
    if (found || !saved.landing_url) { saved.landing_url = location.pathname; saved.referrer = (d.referrer || '').slice(0, 160); saved.captured_at = new Date().toISOString(); }
    try { localStorage.setItem('srvuz_attr_v1', JSON.stringify(saved)); } catch (e) {}
    ATTR = saved;
    $$('[data-attr-fields]').forEach(function (box) {
      KEYS.concat(['landing_url', 'referrer', 'captured_at']).forEach(function (k) {
        var i = d.createElement('input'); i.type = 'hidden'; i.name = k; i.value = saved[k] || ''; box.appendChild(i);
      });
    });
  })();
  function attrString() {
    var o = {}; KEYS.forEach(function (k) { if (ATTR[k]) o[k] = ATTR[k]; });
    return Object.keys(o).length ? JSON.stringify(o).slice(0, 300) : '';
  }
  function saveLocal(key, rec) {
    try { var a = JSON.parse(localStorage.getItem(key) || '[]'); a.push(Object.assign({ at: new Date().toISOString() }, rec, { attribution: ATTR })); localStorage.setItem(key, JSON.stringify(a.slice(-20))); } catch (e) {}
  }

  /* ---------- motion toggle ---------- */
  var mt = $('#motion-toggle');
  function setMotion(off) {
    motionOff = off; root.classList.toggle('nomotion', off);
    mt.setAttribute('aria-pressed', off ? 'true' : 'false'); mt.textContent = off ? 'Resume motion' : 'Pause motion';
    feedSet(); if (off) $$('.rv').forEach(function (e) { e.classList.add('in'); });
  }
  mt.addEventListener('click', function () { setMotion(!motionOff); });

  /* ---------- nav ---------- */
  var burger = $('#burger'), links = $('#nav-links');
  burger.addEventListener('click', function () { var o = links.classList.toggle('open'); burger.setAttribute('aria-expanded', o ? 'true' : 'false'); });
  $$('#nav-links a').forEach(function (a) { a.addEventListener('click', function () { links.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }); });

  /* ---------- reveal ---------- */
  (function () {
    var els = $$('.rv');
    $$('.card,.recipe,.plan,.pcard,.panel,.imsg,.proof li').forEach(function (e) { e.classList.add('rv'); });
    els = $$('.rv');
    if (!('IntersectionObserver' in window) || motionOff) { els.forEach(function (e) { e.classList.add('in'); }); return; }
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } }); }, { rootMargin: '0px 0px -5% 0px' });
    els.forEach(function (e) { io.observe(e); });
    setTimeout(function () { els.forEach(function (e) { e.classList.add('in'); }); }, 3000);
  })();

  /* ---------- dialogs ---------- */
  function openDlg(dlg, trigger) {
    if (!dlg) return; dlg._t = trigger || null;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
  }
  function closeDlg(dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); if (dlg._t && dlg._t.focus) dlg._t.focus(); }
  $$('dialog').forEach(function (dlg) {
    dlg.addEventListener('click', function (e) { if (e.target === dlg) closeDlg(dlg); });
    $$('[data-close]', dlg).forEach(function (b) { b.addEventListener('click', function () { closeDlg(dlg); }); });
    $$('[data-close-nav]', dlg).forEach(function (b) { b.addEventListener('click', function () { if (dlg.close) dlg.close(); }); });
  });
  $$('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () {
      var dlg = d.getElementById(b.getAttribute('data-open'));
      resetSms(); openDlg(dlg, b);
      var f = $('input[type=text],input[type=email]', dlg); if (f) setTimeout(function () { f.focus(); }, 30);
    });
  });
  function validContact(v) { v = (v || '').trim(); return /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v) || v.replace(/\D/g, '').length >= 10; }
  function resetSms() { $('#sms-form').hidden = false; $('#sms-flow').hidden = true; $('#sms-err').hidden = true; }
  $('#sms-form').addEventListener('submit', function (e) {
    e.preventDefault(); var v = $('#sms-in').value;
    if (!validContact(v)) { $('#sms-err').hidden = false; $('#sms-in').setAttribute('aria-invalid', 'true'); $('#sms-in').focus(); return; }
    $('#sms-in').removeAttribute('aria-invalid'); $('#sms-err').hidden = true;
    saveLocal('srvuz_demo_requests_v1', { kind: 'sms_demo_simulated', contact: v.trim().slice(0, 120) });
    $('#sms-form').hidden = true; $('#sms-flow').hidden = false;
  });

  /* ---------- teaser (storyboard only) ---------- */
  (function () {
    var stage = $('#player-stage'), btn = $('#player-play'), beatEl = $('#player-beat'), timeEl = $('#player-time');
    var beats = [['0:00', 'Beat 1 · Wet hands, phone ringing, call answered in 1.8s'], ['0:20', 'Beat 2 · 4 walkaround photos received'], ['0:45', 'Beat 3 · EXIF/GPS verified'], ['1:05', 'Beat 4 · $1,850 quote, owner 1-tap approval sent']];
    var i = 0, t = null;
    function show(n) { stage.setAttribute('data-beat', String(n + 1)); beatEl.textContent = beats[n][1]; timeEl.textContent = beats[n][0] + ' / 1:30'; }
    function stop(reset) { clearInterval(t); t = null; btn.classList.remove('is-playing'); btn.setAttribute('aria-label', 'Play storyboard preview'); if (reset) { stage.setAttribute('data-beat', '0'); beatEl.textContent = 'Storyboard preview'; timeEl.textContent = '0:00 / 1:30'; } }
    function play() {
      btn.classList.add('is-playing'); btn.setAttribute('aria-label', 'Pause storyboard preview');
      if (i >= beats.length) i = 0; show(i);
      t = setInterval(function () { i++; if (i >= beats.length) { stop(false); i = 0; beatEl.textContent = 'Storyboard complete. The final video is not published yet.'; return; } show(i); }, 2600);
    }
    btn.addEventListener('click', function () { if (t) stop(false); else play(); });
    var wl = $('[data-teaser]'); if (wl) wl.addEventListener('click', function () { if (!t) setTimeout(play, 350); });
  })();

  /* ---------- activity feed ---------- */
  var feedList = $('#feed-list'), feedBtn = $('#feed-toggle'), feedItems = $$('li', feedList), feedPaused = false, feedI = -1, feedT = null;
  function feedShow() { feedItems.forEach(function (li, n) { li.classList.toggle('on', n === feedI); }); var li = feedItems[feedI]; if (li) { var top = li.offsetTop - feedList.offsetTop - 8; feedList.scrollTop = Math.max(0, top - 40); } }
  function feedSet() {
    clearInterval(feedT); feedT = null;
    var run = !feedPaused && !motionOff;
    feedBtn.textContent = (feedPaused || motionOff) ? 'Play feed' : 'Pause feed'; feedBtn.setAttribute('aria-pressed', (feedPaused || motionOff) ? 'true' : 'false');
    if (run) { feedT = setInterval(function () { feedI = (feedI + 1) % feedItems.length; feedShow(); }, 2600); }
    else { feedItems.forEach(function (li) { li.classList.add('on'); }); }
  }
  feedBtn.addEventListener('click', function () { feedPaused = !(feedPaused || motionOff); if (motionOff && !feedPaused) { setMotion(false); } if (!feedPaused) { feedItems.forEach(function (li) { li.classList.remove('on'); }); feedI = -1; } feedSet(); });
  if (!motionOff) { feedI = 0; feedItems.forEach(function (li, n) { li.classList.toggle('on', n === 0); }); }
  feedSet();

  /* ---------- passport ---------- */
  var PASS = {"auto": {"id": "SRVUZ-PASS-757ALPHA", "asset": "2025 sports coupe · Full ceramic coating", "date": "2026-11-14", "gps": "Chesapeake / Virginia Beach, VA area", "rec": "Full ceramic coating after paint prep and decontamination. Paint condition 1.1x. 6 of 6 QA angles passed. Invoice released after QA.", "payload": "SRVUZ-PASS-757ALPHA|2025 sports coupe · Full ceramic coating|2026-11-14|Chesapeake / Virginia Beach, VA area|Full ceramic coating after paint prep and decontamination. Paint condition 1.1x. 6 of 6 QA angles passed. Invoice released after QA.|6/6", "hash": "2f2eabce7c2850a3d8b2f40844658e503594c5d2f88bd121752cb0cde2e9cff6"}, "cat": {"id": "SRVUZ-PASS-757BRAVO", "asset": "73-ft coastal catamaran · Gelcoat and deck restoration", "date": "2026-11-14", "gps": "Chesapeake / Virginia Beach, VA area", "rec": "Quote by inspection. Gelcoat restoration with hull and deck protection. 6 of 6 QA angles passed. Invoice released after QA.", "payload": "SRVUZ-PASS-757BRAVO|73-ft coastal catamaran · Gelcoat and deck restoration|2026-11-14|Chesapeake / Virginia Beach, VA area|Quote by inspection. Gelcoat restoration with hull and deck protection. 6 of 6 QA angles passed. Invoice released after QA.|6/6", "hash": "caf53412fd4cbbc0eb8289ae2faa67a96cd2b7115b6a42106925fb68b11eda60"}, "air": {"id": "SRVUZ-PASS-757CHARLIE", "asset": "Business jet · Hangar exterior care", "date": "2026-11-14", "gps": "Chesapeake / Virginia Beach, VA area", "rec": "Quote by inspection. Hangar dry-wash and surface protection. 6 of 6 QA angles passed. Invoice released after QA.", "payload": "SRVUZ-PASS-757CHARLIE|Business jet · Hangar exterior care|2026-11-14|Chesapeake / Virginia Beach, VA area|Quote by inspection. Hangar dry-wash and surface protection. 6 of 6 QA angles passed. Invoice released after QA.|6/6", "hash": "8ac232589acdc07b27793b44cd9d8fc6ccaee47003d73030379ed28d40fbdfd2"}};
  var ORDER = ['auto', 'cat', 'air'], ANG = ['Front', 'Rear', 'Driver side', 'Passenger side', 'Top / glare check', 'Detail close-up'];
  var cur = 'auto';
  function sha(str) {
    if (!(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve(null);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(str)).then(function (b) { return [].map.call(new Uint8Array(b), function (x) { return ('0' + x.toString(16)).slice(-2); }).join(''); });
  }
  function paintPass(k) {
    cur = k; var p = PASS[k];
    $('#pc-id').textContent = p.id; $('#pc-asset').textContent = p.asset; $('#pc-date').textContent = p.date + ' (sample)'; $('#pc-gps').textContent = p.gps; $('#pc-rec').textContent = p.rec; $('#pc-hash').textContent = p.hash;
    $('#pc-angles').innerHTML = ANG.map(function (a) { return '<li><i aria-hidden="true">✓</i>' + a + '</li>'; }).join('');
    $$('#pass-tabs [role=tab]').forEach(function (b) { var on = b.getAttribute('data-pass') === k; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    $('#pass-card').setAttribute('aria-labelledby', 'pt-' + k);
    $('#pass-id').value = p.id; $('#pass-result').hidden = true;
  }
  $$('#pass-tabs [role=tab]').forEach(function (b, n, all) {
    b.addEventListener('click', function () { paintPass(b.getAttribute('data-pass')); });
    b.addEventListener('keydown', function (e) { var j = n; if (e.key === 'ArrowRight' || e.key === 'ArrowDown') j = (n + 1) % all.length; else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') j = (n + all.length - 1) % all.length; else return; e.preventDefault(); all[j].focus(); paintPass(all[j].getAttribute('data-pass')); });
  });
  $$('[data-fill]').forEach(function (b) { b.addEventListener('click', function () { $('#pass-id').value = b.getAttribute('data-fill'); $('#pass-form').dispatchEvent(new Event('submit', { cancelable: true })); }); });
  $('#pass-form').addEventListener('submit', function (e) {
    e.preventDefault(); var v = $('#pass-id').value.trim().toUpperCase(), res = $('#pass-result'), hit = null;
    ORDER.forEach(function (k) { if (PASS[k].id === v) hit = k; });
    res.hidden = false; res.className = 'result';
    if (!hit) { res.className = 'result miss'; res.textContent = 'No sample record for that ID. This verifier returns sample records only: SRVUZ-PASS-757ALPHA, SRVUZ-PASS-757BRAVO or SRVUZ-PASS-757CHARLIE.'; return; }
    if (hit !== cur) paintPass(hit);
    var p = PASS[hit];
    sha(p.payload).then(function (h) {
      var line = (h === null) ? 'Hash shown from the sample record.' : (h === p.hash ? 'SHA-256 recomputed in your browser: match.' : 'SHA-256 recomputed in your browser: mismatch.');
      res.innerHTML = '<b>✓ Verified · Sample record</b>' + esc(p.id) + '<br>' + esc(p.asset) + '<br>Service date ' + esc(p.date) + ' · ' + esc(p.gps) + '<br>6 of 6 QA angles passed<br>' + esc(p.rec) + '<br><span class="mono">' + esc(p.hash.slice(0, 32)) + '…</span><br>' + line;
    });
  });
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  paintPass('auto');

  /* ---------- guardrails mockups ---------- */
  var oxi = $('#oxi'), disc = $('#disc'), dout = $('#disc-out');
  oxi.addEventListener('input', function () { $('#oxi-out').textContent = (+oxi.value).toFixed(1) + 'x'; });
  disc.addEventListener('input', function () {
    var v = +disc.value;
    if (v < 1450) { disc.value = 1450; dout.innerHTML = 'Blocked: $' + v.toLocaleString('en-US') + ' is below this example quote’s price floor. Owner approval required. Quote held at $1,450.'; }
    else dout.textContent = 'Quote: ' + money(v);
  });
  $$('.rbtn').forEach(function (b) { b.addEventListener('click', function () {
    $$('.rbtn').forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
    var o = $('#reply-out'); o.hidden = false;
    o.textContent = b.getAttribute('data-reply') === 'YES' ? 'YES' : 'EDIT';
    var note = d.createElement('span'); note.className = 'sr'; note.textContent = ' Sample reply. Nothing was sent.'; o.appendChild(note);
  }); });

  /* ---------- ROI + economics ---------- */
  var FEES = { 1: 697, 2: 997 };
  function numVal(id) { var n = parseFloat($(id).value); return isFinite(n) && n >= 0 ? n : 0; }
  function paintRoi() {
    var m = numVal('#roi-miss'), j = numVal('#roi-job');
    var leak = m * 4.33 * 0.25 * j, tier = leak < 45000 ? 1 : 2, fee = FEES[tier];
    $('#roi-leak').textContent = money(leak);
    $('#roi-tier').textContent = tier === 1 ? 'Tier 1 — Managed R.A.C.E. Front-Office Core' : 'Tier 2 — Custom Multi-Bay / Marine / Aviation FDE';
    $('#roi-net').textContent = (leak - fee < 0 ? '-' : '') + money(Math.abs(leak - fee));
    $('#roi-net-note').textContent = 'Leak minus the $' + fee + ' Tier ' + tier + ' monthly fee. Setup fees are one-time and not included.';
    var c1 = $('#roi-cta1'), c2 = $('#roi-cta2');
    c1.hidden = tier === 2; c2.className = 'btn ' + (tier === 2 ? 'btn--primary' : 'btn--ghost');
    c2.setAttribute('data-tier', tier === 2 ? 'tier2' : 'tier1');
    paintEcon(j);
  }
  function paintEcon(j) {
    $('#econ-job').textContent = money(j);
    var rows = [
      ['Self-Serve Solo', '$149/mo ($119/mo annual)', '$1,788 monthly billing, or $1,428 annual', 149],
      ['Self-Serve Crew', '$199/mo ($159/mo annual)', '$2,388 monthly billing, or $1,908 annual', 199],
      ['Tier 1 · R.A.C.E. Core', '$697/mo', '$10,864 ($2,500 setup + 12 × $697)', 697],
      ['Tier 2 · Multi-Bay / Marine / Aviation', '$997/mo', '$26,964 ($15,000 setup + 12 × $997)', 997],
      ['Tier 3 · Enterprise Fleet', '$2,500/mo', '$55,000+ ($25,000 minimum setup + 12 × $2,500)', 2500]
    ];
    $('#econ-rows').innerHTML = rows.map(function (r) {
      return '<tr><th scope="row" style="text-transform:none;letter-spacing:0;font-size:15px;font-weight:600;color:inherit;background:none">' + r[0] + '</th><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + (j > 0 ? Math.ceil(r[3] / j) + ' job' + (Math.ceil(r[3] / j) === 1 ? '' : 's') : 'Enter a job value') + '</td></tr>';
    }).join('');
  }
  $('#roi-miss').addEventListener('input', paintRoi); $('#roi-job').addEventListener('input', paintRoi);
  $('#roi-form').addEventListener('submit', function (e) { e.preventDefault(); });
  paintRoi();

  /* ---------- pricing tabs + billing ---------- */
  var ptabs = $$('#price-tabs [role=tab]');
  function selTab(b) {
    ptabs.forEach(function (x) { var on = x === b; x.setAttribute('aria-selected', on ? 'true' : 'false'); x.tabIndex = on ? 0 : -1; $('#' + x.getAttribute('aria-controls')).hidden = !on; });
  }
  ptabs.forEach(function (b, n) {
    b.addEventListener('click', function () { selTab(b); });
    b.addEventListener('keydown', function (e) { var j = n; if (e.key === 'ArrowRight') j = (n + 1) % ptabs.length; else if (e.key === 'ArrowLeft') j = (n + ptabs.length - 1) % ptabs.length; else if (e.key === 'Home') j = 0; else if (e.key === 'End') j = ptabs.length - 1; else return; e.preventDefault(); ptabs[j].focus(); selTab(ptabs[j]); });
  });
  var bm = $('#bill-m'), ba = $('#bill-a');
  function bill(annual) {
    bm.setAttribute('aria-pressed', annual ? 'false' : 'true'); ba.setAttribute('aria-pressed', annual ? 'true' : 'false');
    $$('#panel-self [data-m]').forEach(function (el) { el.textContent = el.getAttribute(annual ? 'data-a' : 'data-m'); });
  }
  bm.addEventListener('click', function () { bill(false); }); ba.addEventListener('click', function () { bill(true); });

  /* ---------- tier hint links ---------- */
  $$('[data-tier]').forEach(function (a) { a.addEventListener('click', function () { $('#tier-hint').value = a.getAttribute('data-tier') || ''; }); });

  /* ---------- application (stores only; never sends) ---------- */
  var af = $('#apply-form');
  af.addEventListener('submit', function (e) {
    e.preventDefault();
    var err = $('#apply-err'); err.hidden = true;
    var verticals = $$('input[name=vertical]:checked', af).map(function (x) { return x.value; });
    var body = { facility: $('#facility').value, verticals: verticals, revenue_band: $('#revenue').value, bays: $('#bays').value, contact: $('#contact').value, tier_hint: $('#tier-hint').value, attribution: attrString() };
    var miss = !body.facility.trim() ? 'Enter your shop or facility name.' : !verticals.length ? 'Choose at least one vertical.' : !body.revenue_band ? 'Select a monthly revenue band.' : !body.bays.trim() ? 'Enter your bays or mobile units.' : !body.contact.trim() ? 'Enter a direct mobile number or email.' : '';
    if (miss) { err.textContent = miss; err.hidden = false; return; }
    fetch('/api/b2b/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().then(function (j) { return { http: r.status, j: j }; }).catch(function () { return { http: r.status, j: null }; }); })
      .then(function (o) {
        if (o.j && o.j.stored === true && o.j.sent === false) {
          af.hidden = true; var ok = $('#apply-ok'); ok.hidden = false;
          ok.textContent = 'Application saved for ' + o.j.facility + '. Verticals: ' + o.j.verticals.join(', ') + '. Revenue band: ' + o.j.revenue_band + '. We review every application and reply with an audit time. Nothing was sent to you automatically.';
          ok.focus(); return;
        }
        err.textContent = o.http === 429 ? 'Too many requests. Try again in a minute.' : 'We could not save the application (HTTP ' + o.http + '). Try again in a minute or call 757-689-9821.'; err.hidden = false;
      }).catch(function () { err.textContent = 'We could not save the application. Try again in a minute or call 757-689-9821.'; err.hidden = false; });
  });

  /* ---------- floating drawer: simulated intake ---------- */
  var drawer = $('#live-drawer'), dchat = $('#dchat'), dq = $('#dq');
  var SCEN = {
    'Ceramic on a sports coupe': ['Hey, I need full ceramic on a 2025 Porsche 911 GT3.', 'Sent your secure walkaround upload link. Snap 4 angles so I can lock your exact surface scope.', 'EXIF/GPS verified · Paint condition 1.1x · Hard floor locked: $1,850 · High-ticket alert texted to owner.'],
    'Wash on a 50-ft cruiser': ['Wash pricing on a 50-ft cruiser?', 'Marine work is quoted by inspection. Send 4 photos of the hull and deck and I will request your inspection time.', 'EXIF/GPS verified · Quote by inspection · Inspection request sent to owner.'],
    'Hangar aircraft care': ['Looking for hangar care on a light jet.', 'Aviation work is quoted by inspection. Send the tail number and 4 walkaround photos and I will request your inspection time.', 'Tail number captured · Quote by inspection · Inspection request sent to owner.']
  };
  function addMsg(cls, label, text) { var e = d.createElement('div'); e.className = 'evt ' + cls; var s = d.createElement('small'); s.textContent = label; e.appendChild(s); e.appendChild(d.createTextNode(text)); dchat.appendChild(e); }
  function drawerReset() {
    dchat.innerHTML = ''; addMsg('evt--out', 'SRVUZ · Sample', 'Hi, you reached the shop. What do you need done?');
    dq.innerHTML = ''; Object.keys(SCEN).forEach(function (k) { var b = d.createElement('button'); b.type = 'button'; b.textContent = k; b.addEventListener('click', function () { run(k); }); dq.appendChild(b); });
  }
  function run(k) {
    var s = SCEN[k]; dq.innerHTML = '';
    addMsg('evt--in', 'You · Sample', s[0]);
    setTimeout(function () { addMsg('evt--out', 'SRVUZ · 1.7s · Sample', s[1]); }, motionOff ? 0 : 500);
    setTimeout(function () { addMsg('evt--sys', 'System status · Sample', s[2]); var b = d.createElement('button'); b.type = 'button'; b.textContent = 'Start over'; b.addEventListener('click', drawerReset); dq.appendChild(b); }, motionOff ? 0 : 1200);
  }
  $('#launcher').addEventListener('click', function () { drawerReset(); $('#dph-out').textContent = ''; openDlg(drawer, $('#launcher')); });
  $('#dphone').addEventListener('submit', function (e) {
    e.preventDefault(); var v = $('#dph').value, out = $('#dph-out');
    if (v.replace(/\D/g, '').length < 10) { out.textContent = 'Enter a 10-digit mobile number.'; return; }
    saveLocal('srvuz_demo_requests_v1', { kind: 'drawer_sms_demo_simulated', phone: v.trim().slice(0, 30) });
    out.textContent = 'Saved in this browser only. Nothing was sent. Real SMS demos are pending carrier registration, so use the application to book a live run-through.';
  });
  $$('.dq').forEach(function () {});
})();
/* SRVUZ home: scroll story driver.
   Reuses the previous srvuz.com door engine (a WebGL worker that renders chrome 3D words and glass assets
   over a caustic field). This file only measures the page and posts state; it makes no network calls.
   Scenes: door (3D Software / Services words) -> os (pinned, 4 beats, glass car turns with scroll)
   -> detailing (pinned, 4 beats, car / yacht / jet / tower hand over) -> normal sections (GL paused).
   Fallbacks: prefers-reduced-motion, "Pause motion", no WebGL, or a failed worker all drop to the static,
   stacked layout with CSS type for the words and line-art assets. */
(function () {
  'use strict';
  var d = document, root = d.documentElement;
  var TAU = Math.PI * 2;
  function $(s, c) { return (c || d).querySelector(s); }
  function $$(s, c) { return [].slice.call((c || d).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function smooth(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }

  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  var reduce = mq.matches;
  var coarse = window.matchMedia ? matchMedia('(pointer: coarse)').matches : false;
  var lowPower = coarse || (navigator.hardwareConcurrency || 8) <= 4;
  var paused = false;            // "Pause motion" button (os.js toggles .nomotion)
  var dead = false;              // worker failed
  var worker = null, glOk = false, doorShown = false;
  var scenes = $$('.scene');
  var doorSec = $('#door');
  var canvas = null;            // created only after a WebGL probe passes, so no-GL pages never get one
  var WANTED = ['car', 'yacht', 'jet', 'tower'];
  var navH = 64;
  var pointer = { x: -9999, y: -9999, nx: 0, ny: 0, on: false };
  var lastKey = '', lastPost = 0, lastY = -1, forceUntil = 0, hiddenSent = null, raf = 0;

  function motionOn() { return !reduce && !paused; }
  function syncMode() {
    var live = motionOn();
    root.classList.toggle('story-live', live);
    root.classList.toggle('story-static', !live);
    if (!live) {
      root.classList.remove('gl-on', 'door-settled');
      if (worker) post({ type: 'state', hidden: true });
      hiddenSent = true;
    } else {
      root.classList.remove('no-gl');
      if (dead) root.classList.add('no-gl');
      hiddenSent = null; forceUntil = performance.now() + 1500;
      if (doorShown && glOk) root.classList.add('gl-on', 'door-settled');
      if (!worker && !dead) bootGL();
      kick();
    }
    root.classList.toggle('no-gl', !live || dead);
  }
  if (mq.addEventListener) mq.addEventListener('change', function (e) { reduce = e.matches; root.classList.toggle('reduce', reduce); syncMode(); });
  new MutationObserver(function () {
    var off = root.classList.contains('nomotion');
    if (off !== paused) { paused = off; syncMode(); }
  }).observe(root, { attributes: true, attributeFilter: ['class'] });
  paused = root.classList.contains('nomotion');

  if (!coarse) {
    addEventListener('pointermove', function (e) {
      pointer.x = e.clientX; pointer.y = e.clientY; pointer.on = true;
      pointer.nx = e.clientX / innerWidth * 2 - 1; pointer.ny = e.clientY / innerHeight * 2 - 1;
      kick();
    }, { passive: true });
    d.addEventListener('pointerleave', function () { pointer.on = false; pointer.x = pointer.y = -9999; });
  }

  /* ---------- measuring ---------- */
  function rectOf(el) { var r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; }

  function sceneInfo(el) {
    var r = el.getBoundingClientRect(), pin = $('.scene__pin', el);
    var pinH = pin ? pin.offsetHeight : innerHeight;
    var travel = Math.max(1, r.height - pinH);
    var p = clamp((navH - r.top) / travel, 0, 1);
    var enter = smooth(1 - (r.top - navH) / (innerHeight * 0.9));
    var leave = smooth((r.bottom) / (innerHeight * 0.9));
    var v = Math.min(enter, leave);
    var st = $('.scene__stage', el);
    return { el: el, p: p, v: v, r: r, stage: st ? rectOf(st) : null, n: +el.dataset.beats || 1, kind: el.dataset.scene };
  }

  function compute() {
    var vw = innerWidth, vh = innerHeight, sy = scrollY;
    var best = null;
    var infos = scenes.map(sceneInfo);
    infos.forEach(function (s) { if (!best || s.v > best.v) best = s; });

    // beats + rail + CSS progress, even when the canvas is off
    infos.forEach(function (s) {
      var bi = Math.min(s.n - 1, Math.floor(s.p * s.n + 1e-6));
      if (s.el.getAttribute('data-active') !== String(bi)) {
        s.el.setAttribute('data-active', String(bi));
        $$('.beat', s.el).forEach(function (b, i) { b.classList.toggle('is-active', i === bi); });
        $$('.scene__rail li', s.el).forEach(function (li, i) { li.classList.toggle('is-active', i === bi); });
        $$('.scene__spec li', s.el).forEach(function (li) { li.classList.toggle('is-on', +li.getAttribute('data-for') === bi); });
      }
      s.el.style.setProperty('--p', s.p.toFixed(4));
      var u = s.p * s.n, k = Math.min(s.n - 1, Math.floor(u)), f = u - k;
      s.k = k; s.f = f;
      s.el.style.setProperty('--f', f.toFixed(4));
      s.el.style.setProperty('--yaw', ((s.kind === 'os' ? s.p * 360 : (f - 0.5) * 160)).toFixed(1) + 'deg');
      var act = $$('.fb', s.el);
      if (act.length) act.forEach(function (fb, i) { fb.classList.toggle('is-on', s.kind === 'os' ? i === 0 : i === k); });
    });

    // door words: scroll turns them away and lifts them (parallax)
    var words = [];
    var dp = 0;
    if (doorSec) {
      var dr = doorSec.getBoundingClientRect();
      dp = clamp(-dr.top / Math.max(1, dr.height * 0.7), 0, 1);
    }
    if (motionOn() && glOk) {
      $$('.door-word[data-door-choice]').forEach(function (a) {
        var r = a.getBoundingClientRect();
        if (r.width < 8 || r.height < 8 || r.top >= vh || r.bottom <= 0) return;
        words.push({
          t: (a.textContent || '').replace(/\s+/g, ''), x: r.left, y: r.top, w: r.width, h: r.height,
          hot: (a.matches(':hover') || d.activeElement === a) ? 1 : 0,
          ry: dp * 1.1, rx: -dp * 0.3, sc: 1 - dp * 0.22, dy: -dp * vh * 0.05
        });
      });
    }

    // glass asset
    var story = { m: 0, x: vw / 2, y: vh / 2, w: 10, h: 10, sc: 0, yaw: 0, pitch: 0, on: 0 };
    if (best && best.v > 0.01 && best.stage) {
      var st = best.stage, m = 0, dip = 1, yaw = 0, pitch = 0;
      if (best.kind === 'os') { yaw = 0.35 + best.p * TAU * 1.0; pitch = 0.12 * Math.sin(best.p * Math.PI); }
      else {
        m = best.k;
        var a = best.k === 0 ? 1 : smooth(best.f / 0.16), b = best.k === best.n - 1 ? 1 : smooth((1 - best.f) / 0.16);
        dip = Math.min(a, b);
        yaw = (best.f - 0.5) * Math.PI * 1.1; pitch = 0.1 * Math.sin(best.f * Math.PI);
      }
      story = { m: m, x: st.x + st.w / 2, y: st.y + st.h / 2, w: st.w, h: st.h, sc: best.v * dip, yaw: yaw, pitch: pitch, on: 1 };
    }
    var anyScene = !!(best && best.v > 0.01);
    var doorVisible = words.length > 0 || (doorSec && doorSec.getBoundingClientRect().bottom > 0);
    return { vw: vw, vh: vh, sy: sy, words: words, story: story, need: anyScene || doorVisible, anyScene: anyScene };
  }

  /* ---------- worker ---------- */
  function post(msg) { if (worker) { try { worker.postMessage(msg); } catch (e) { /* closed */ } } }
  function webglReady() {
    var c = d.createElement('canvas');
    if (typeof c.transferControlToOffscreen !== 'function' || typeof OffscreenCanvas !== 'function' || typeof Worker !== 'function') return false;
    try {
      var probe = d.createElement('canvas');
      var gl = probe.getContext('webgl2') || probe.getContext('webgl');
      if (!gl) return false;
      var lose = gl.getExtension && gl.getExtension('WEBGL_lose_context');
      if (lose) lose.loseContext();
      return true;
    } catch (e) { return false; }
  }
  function fail(why) {
    if (dead) return;
    dead = true; glOk = false;
    try { console.info('SRVUZ_STORY_FAIL', why || 'worker'); } catch (e) {}
    root.classList.remove('gl-on', 'door-settled', 'door-glass');
    root.classList.add('no-gl');
    if (worker) { try { worker.terminate(); } catch (e) {} worker = null; }
  }
  var canvasHandedOff = false;
  function bootGL() {
    if (worker || dead || !motionOn()) return;
    if (canvasHandedOff) return;           // a canvas can only be transferred once
    if (!webglReady()) { fail('no webgl'); return; }
    var off;
    canvas = d.createElement('canvas'); canvas.id = 'gl'; canvas.setAttribute('aria-hidden', 'true');
    d.body.insertBefore(canvas, d.body.firstChild);
    try { off = canvas.transferControlToOffscreen(); } catch (e) { fail('offscreen'); if (canvas.parentNode) canvas.parentNode.removeChild(canvas); return; }
    canvasHandedOff = true;
    var c = compute();
    try { worker = new Worker('assets/optical-gl.js?v=11'); } catch (e) { fail('worker'); return; }
    worker.onerror = function (ev) { fail(ev && (ev.message || ev.filename) || 'worker error'); if (ev && ev.preventDefault) ev.preventDefault(); };
    worker.onmessage = onMsg;
    var msg = state(c, 'init'); msg.canvas = off; msg.wanted = WANTED;
    worker.postMessage(msg, [off]);
    setTimeout(function () { if (!glOk) fail('timeout'); }, 12000);
  }
  var doorTimer = 0;
  function onMsg(ev) {
    var m = ev.data || {};
    if (dead) return;
    if (m.type === 'fail' || m.type === 'lost') { fail(m.message || m.type); return; }
    if (m.type === 'ok' || m.type === 'restored') {
      glOk = true; root.classList.remove('no-gl');
      // Words in view: wait for the glass frame ('door'). Otherwise (reloaded mid-page) show now.
      var c = compute();
      if (!c.words.length) { doorShown = true; root.classList.add('gl-on', 'door-settled'); }
      else if (!doorTimer) doorTimer = setTimeout(function () { if (!doorShown) { doorShown = true; root.classList.add('gl-on'); } }, 3000);
    }
    if (m.type === 'door' && !reduce && glOk) {
      doorShown = true;
      clearTimeout(doorTimer);
      root.classList.add('gl-on', 'door-glass');
      requestAnimationFrame(function () { if (!dead && motionOn()) root.classList.add('door-settled'); });
    }
    if (m.type === 'focus' && m.model) root.dataset.glModel = m.model;
  }
  function state(c, type) {
    return {
      type: type || 'state', vw: c.vw, vh: c.vh, sy: c.sy,
      dpr: Math.min(devicePixelRatio || 1, lowPower ? 1 : 1.75),
      lowPower: lowPower, reduce: reduce, frozen: paused,
      doorWords: c.words, doorPage: true, story: c.story, slots: [], centers: [], wanted: WANTED,
      pointer: { x: pointer.x, y: pointer.y, nx: pointer.nx, ny: pointer.ny, on: pointer.on }
    };
  }

  /* ---------- loop ---------- */
  function kick() { forceUntil = Math.max(forceUntil, performance.now() + 400); if (!raf) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0;
    if (d.hidden) return;
    var y = scrollY;
    var busy = now < forceUntil || y !== lastY;
    if (busy || now - lastPost > 250) {
      lastY = y;
      var c = compute();
      var need = motionOn() && !dead && c.need;
      if (worker && glOk) {
        // Pause rendering whenever neither the door nor a scene is on screen (battery on phones).
        var hide = !need;
        if (hide !== hiddenSent) { hiddenSent = hide; root.classList.toggle('gl-idle', hide); }
        var key = [c.vw, c.vh, Math.round(c.sy), c.story.m, c.story.sc.toFixed(3), c.story.yaw.toFixed(3), Math.round(c.story.x), Math.round(c.story.y),
          c.words.map(function (w) { return Math.round(w.x) + ':' + Math.round(w.y) + ':' + w.hot + ':' + w.sc.toFixed(2); }).join('|'),
          Math.round(pointer.x / 8), Math.round(pointer.y / 8), hide].join(',');
        if (key !== lastKey) {
          lastKey = key; lastPost = now;
          var msg = state(c); msg.hidden = hide;
          post(msg);
        }
      }
    }
    // Idle: keep a slow heartbeat only while the page is moving. The worker animates itself.
    if (busy || (worker && glOk && now - lastPost < 1000)) raf = requestAnimationFrame(tick);
    else raf = setTimeout(function () { raf = 0; kick(); }, 250);
  }
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', function () { forceUntil = performance.now() + 600; kick(); }, { passive: true });
  addEventListener('orientationchange', kick, { passive: true });
  d.addEventListener('visibilitychange', function () {
    if (worker) post({ type: 'state', hidden: d.hidden });
    if (!d.hidden) { hiddenSent = null; kick(); }
  });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(kick);

  /* nav height for pin math */
  var navEl = $('.nav');
  if (navEl) navH = navEl.offsetHeight || 64;
  addEventListener('resize', function () { if (navEl) navH = navEl.offsetHeight || 64; document.documentElement.style.setProperty('--nav-h', navH + 'px'); }, { passive: true });
  d.documentElement.style.setProperty('--nav-h', navH + 'px');
  scenes.forEach(function (el) { el.style.setProperty("--n", el.dataset.beats || "1"); });

  function start() {
    syncMode();
    if (motionOn()) {
      var go = function () { bootGL(); kick(); };
      if (d.readyState === 'complete') requestAnimationFrame(function () { requestAnimationFrame(go); });
      else addEventListener('load', function () { requestAnimationFrame(function () { requestAnimationFrame(go); }); }, { once: true });
    }
    kick();
  }
  start();
})();
