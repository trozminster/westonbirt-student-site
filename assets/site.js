
(function () {
  'use strict';
  var SALT = 'westonbirt-maths-student-site', HASH = '3ed45339cc92bfd6b343ede0e8bd6f4d6bd3da637f5380fafb8d9e7b7991a793', UNLOCK = 'wb-student-unlocked';
  var OPEN_YK = ["y11fm"];      // Card VM (29.61): years whose every lesson is open, from pipeline/csv/site_open_classes.csv
  function yearOpen(yk) { return OPEN_YK.indexOf(yk) >= 0; }
  function pageOpen() {
    var yk = document.body.getAttribute('data-yk') || (document.body.getAttribute('data-page') || '').split('/')[0];
    if (!yk) { var ps = location.pathname.split('/'); yk = ps[ps.length - 2] || ''; }
    return yearOpen(yk);
  }
  function sget(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
  function sset(k, v) { try { if (v === null) window.sessionStorage.removeItem(k); else window.sessionStorage.setItem(k, v); } catch (e) {} }
  function lget(k) { try { return JSON.parse(window.localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lset(k, v) { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  // ---- Card MK (29.21): THE "I CAN" RATINGS' ONE STORAGE MODULE. OLE, 17 Oct 2026: "browser first - to test before
  // building into school login." Everything else reads and writes ratings through these four calls, so a school login
  // replaces this block and nothing else. A year's ratings: { lesson id: { s1: 'can'|'nearly'|'not', s2: ... } }.
  // Kept in memory too, so the taps still work for this visit when the browser won't store anything.
  var Ratings = (function () {
    var P = 'wb-rating:', mem = {};
    function load(y) { if (!mem[y]) { var o = lget(P + y); mem[y] = (o && typeof o === 'object') ? o : {}; } return mem[y]; }
    return {
      year: function (y) { return load(y); },
      get: function (y, lid) { return load(y)[lid] || {}; },
      set: function (y, lid, lo, v) {
        var o = load(y), r = o[lid] || {};
        if (v) r[lo] = v; else delete r[lo];
        if (Object.keys(r).length) o[lid] = r; else delete o[lid];
        lset(P + y, o);
      },
      saved: function () { try { var k = 'wb-rating-probe'; window.localStorage.setItem(k, '1'); window.localStorage.removeItem(k); return true; } catch (e) { return false; } }
    };
  })();
  var RATING_ORDER = { not: 0, nearly: 1, can: 2 }, RATING_WORD = { not: 'Not yet', nearly: 'Nearly', can: 'I can do this' };
  function worst(r) { var w = null; for (var k in r) if (r.hasOwnProperty(k) && RATING_ORDER.hasOwnProperty(r[k]) && (w === null || RATING_ORDER[r[k]] < RATING_ORDER[w])) w = r[k]; return w; }
  // Card UJ (29.59): a rating on an Extension LO never counts towards a lesson's worst rating; it has its own, worstExt
  function xkeys(s) { var o = {}; (s || '').split('|').forEach(function (k) { if (k) o[k] = 1; }); return o; }
  function worstIn(r, x, want) { var c = {}; for (var k in r) if (r.hasOwnProperty(k) && !!(x && x[k]) === want) c[k] = r[k]; return worst(c); }
  function worstCore(r, x) { return worstIn(r, x, false); }
  function worstExt(r, x) { return worstIn(r, x, true); }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function todayISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fmt(iso) { if (!iso) return 'date to be set'; var p = iso.split('-'), d = new Date(+p[0], +p[1] - 1, +p[2]); return DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MON[d.getMonth()]; }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function unlocked() { return sget(UNLOCK) === '1'; }
  // ---- SHA-256 (the PIN is checked against a salted hash; the code itself is never in the page)
  function sha256(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var mp = Math.pow, max = mp(2, 32), i, j, result = '', words = [], blen = ascii.length * 8;
    var hash = [], k = [], pc = 0, isC = {};
    for (var cand = 2; pc < 64; cand++) { if (!isC[cand]) { for (i = 0; i < 313; i += cand) isC[i] = cand;
      hash[pc] = (mp(cand, .5) * max) | 0; k[pc++] = (mp(cand, 1 / 3) * max) | 0; } }
    hash = hash.slice(0, 8);
    ascii += '\x80'; while (ascii.length % 64 - 56) ascii += '\x00';
    for (i = 0; i < ascii.length; i++) { j = ascii.charCodeAt(i); words[i >> 2] |= j << ((3 - i) % 4) * 8; }
    words[words.length] = ((blen / max) | 0); words[words.length] = (blen);
    for (j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oh = hash; hash = hash.slice(0, 8);
      for (i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2], a = hash[0], e = hash[4];
        var t1 = hash[7] + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25)) + ((e & hash[5]) ^ ((~e) & hash[6])) + k[i]
          + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var t2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(t1 + t2) | 0].concat(hash); hash[4] = (hash[4] + t1) | 0;
      }
      for (i = 0; i < 8; i++) hash[i] = (hash[i] + oh[i]) | 0;
    }
    for (i = 0; i < 8; i++) for (j = 3; j + 1; j--) { var b = (hash[i] >> (j * 8)) & 255; result += (b < 16 ? '0' : '') + b.toString(16); }
    return result;
  }
  // ---- PIN pad
  var LOCK_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"></rect><path d="M8 11V7a4 4 0 0 1 8 0v4"></path></svg>';
  var LOGO_IMG = '<img class="logo" src="../assets/westonbirt_logo.png" alt="Westonbirt School" width="121" height="80" decoding="async" loading="lazy">';   // Card KP job 6 (year pages sit one folder down)
  function openPin(onOk) {
    var pin = '', bg = document.createElement('div');
    bg.className = 'pinbg';
    bg.innerHTML = '<div class="pinbox" role="dialog" aria-modal="true" aria-label="Teacher unlock"><div class="pk">TEACHER UNLOCK</div>' +
      '<div class="pt">Enter the code to open lessons that haven\'t been taught yet.</div><div class="dots"><span class="dotp"></span><span class="dotp"></span><span class="dotp"></span></div>' +
      '<div class="pinerr" hidden>That code isn\'t right. Try again.</div><div class="keys"></div><button class="cancel">Cancel</button></div>';
    var keys = bg.querySelector('.keys'), dots = bg.querySelectorAll('.dotp'), err = bg.querySelector('.pinerr');
    function draw() { for (var i = 0; i < 3; i++) dots[i].className = 'dotp' + (i < pin.length ? ' on' : ''); }
    function close() { document.removeEventListener('keydown', onKey); bg.remove(); }
    function check() {
      if (sha256(SALT + ':' + pin) === HASH) { sset(UNLOCK, '1'); close(); onOk(); }
      else { pin = ''; err.hidden = false; draw(); }
    }
    function press(v) {
      if (v === 'del') { pin = pin.slice(0, -1); err.hidden = true; draw(); return; }
      if (v === 'ok') { check(); return; }
      if (pin.length >= 3) return;
      pin += v; err.hidden = true; draw();
      if (pin.length === 3) check();
    }
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok'].forEach(function (k) {
      var b = document.createElement('button'); b.className = 'key'; b.type = 'button';
      b.textContent = k === 'del' ? '\u232B' : (k === 'ok' ? '\u2713' : k);
      b.setAttribute('aria-label', k === 'del' ? 'Delete' : (k === 'ok' ? 'Enter' : k));
      b.addEventListener('click', function () { press(k); }); keys.appendChild(b);
    });
    function onKey(e) { if (/^[0-9]$/.test(e.key)) press(e.key); else if (e.key === 'Backspace') press('del'); else if (e.key === 'Enter') press('ok'); else if (e.key === 'Escape') close(); }
    document.addEventListener('keydown', onKey);
    bg.querySelector('.cancel').addEventListener('click', close);
    bg.addEventListener('click', function (e) { if (e.target === bg) close(); });
    document.body.appendChild(bg); draw();
    var first = keys.querySelector('button'); if (first) first.focus();
  }
  window.WBStudent = { openPin: openPin, unlocked: unlocked, todayISO: todayISO, relock: function () { sset(UNLOCK, null); }, ratings: Ratings };
  // Card MK: the rating card on a lesson page (after the exit ticket)
  function wireRatings() {
    var pg = (document.body.getAttribute('data-page') || '').split('/'), y = pg[0], lid = pg.slice(1).join('/');
    var rows = document.querySelectorAll('.rtrow');
    if (!rows.length) return;
    function draw() {
      var r = Ratings.get(y, lid);
      Array.prototype.forEach.call(rows, function (row) {
        var lo = row.getAttribute('data-lo');
        Array.prototype.forEach.call(row.querySelectorAll('.rtb'), function (b) { b.setAttribute('aria-pressed', r[lo] === b.getAttribute('data-v') ? 'true' : 'false'); });
      });
    }
    Array.prototype.forEach.call(rows, function (row) {
      var lo = row.getAttribute('data-lo');
      Array.prototype.forEach.call(row.querySelectorAll('.rtb'), function (b) {
        b.addEventListener('click', function () { var v = b.getAttribute('data-v'); Ratings.set(y, lid, lo, Ratings.get(y, lid)[lo] === v ? null : v); draw(); });
      });
    });
    var note = document.getElementById('rtnote');
    if (note && !Ratings.saved()) note.textContent = 'Your ratings are saved on this device only, and this browser isn’t saving them: they will be gone when you close the page.';
    draw();
  }
  function lockScreen(lock, what, opensText) {
    var yr = document.body.getAttribute('data-year');
    lock.innerHTML = '<div class="kick">' + LOCK_SVG + ' Not open yet</div><h1>This ' + what + ' is locked</h1>' +
      '<p>' + opensText + '</p>' +
      '<a class="rev" href="index.html" style="text-decoration:none">← All ' + esc(yr) + ' lessons</a>' +
      '<button class="unl" type="button" id="unlockbtn">' + LOCK_SVG + ' Teacher unlock</button>';
    document.getElementById('unlockbtn').addEventListener('click', function () { openPin(function () { location.reload(); }); });
  }
  (function () {                                     // Card RN (29.38): tap a picture to enlarge it
    function stacks() { return document.querySelectorAll('.fig .stack, .cfig .stack'); }
    function ok(s) { return !s.closest('button, a, .lbx'); }
    Array.prototype.forEach.call(stacks(), function (s) {
      if (!ok(s)) return;
      s.setAttribute('tabindex', '0'); s.setAttribute('role', 'button'); s.setAttribute('aria-label', 'Enlarge picture');
      s.classList.add('zoomable');
    });
    function open(s) {
      var ar = +s.getAttribute('data-ar');
      if (!ar) { var im = s.querySelector('img'); ar = im && im.naturalWidth ? im.naturalWidth / im.naturalHeight : 1.2; }
      var bg = document.createElement('div'); bg.className = 'lbx';
      bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-label', 'Picture, enlarged');
      var c = s.cloneNode(true);
      c.removeAttribute('tabindex'); c.removeAttribute('role'); c.removeAttribute('aria-label'); c.classList.remove('zoomable');
      c.style.setProperty('max-width', 'none', 'important');
      c.style.width = 'min(96vw, calc(86vh * ' + ar + '))';
      Array.prototype.forEach.call(c.querySelectorAll('img'), function (i) { i.loading = 'eager'; });
      var x = document.createElement('button'); x.type = 'button'; x.className = 'lbxx'; x.textContent = 'Close';
      bg.appendChild(c); bg.appendChild(x);
      function close() { document.removeEventListener('keydown', key, true); bg.remove(); try { s.focus({ preventScroll: true }); } catch (e) { s.focus(); } }
      function key(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { e.preventDefault(); x.focus(); } }
      bg.addEventListener('click', close);
      document.addEventListener('keydown', key, true);
      document.body.appendChild(bg); x.focus();
    }
    document.addEventListener('click', function (e) {
      var s = e.target.closest && e.target.closest('.stack.zoomable'); if (s) { e.preventDefault(); open(s); }
    });
    document.addEventListener('keydown', function (e) {
      var s = e.target.classList && e.target.classList.contains('zoomable') ? e.target : null;
      if (s && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); open(s); }
    });
  })();
  var kind = document.body.getAttribute('data-kind');

  // ================= NO-DEVICE SHEET (Card RP, 29.43): the lesson's own lock =================
  if (kind === 'sheet') {
    var shd = document.body.getAttribute('data-date'), shm = document.getElementById('sheet'), shl = document.getElementById('lockscreen');
    if (shm && shl && document.body.getAttribute('data-extra') !== '1' && !pageOpen() && (!shd || shd > todayISO()) && !unlocked()) {
      shm.hidden = true; shl.hidden = false;
      lockScreen(shl, 'sheet', shd ? 'It opens on ' + esc(document.body.getAttribute('data-opens')) + ', the day you\'re taught the lesson.' : 'Its lesson hasn\'t got a date yet.');
    }
    return;
  }

  // ================= LESSON =================
  if (kind === 'lesson') {
    var date = document.body.getAttribute('data-date'), today = todayISO();
    var lesson = document.getElementById('lesson'), lock = document.getElementById('lockscreen');
    var extra = document.body.getAttribute('data-extra') === '1';   // Card KQ: cut from the schedule, never locked
    var future = !extra && !pageOpen() && (!date || date > today);
    if (future && !unlocked()) {
      lesson.hidden = true; lock.hidden = false;
      var yr = document.body.getAttribute('data-year');
      lock.innerHTML = '<div class="kick">' + LOCK_SVG + ' Not open yet</div><h1>This lesson is locked</h1>' +
        '<p>' + (date ? 'It opens on ' + esc(document.body.getAttribute('data-opens')) + ', the day you\'re taught it.' : 'It hasn\'t got a date yet.') + '</p>' +
        '<a class="rev" href="index.html" style="text-decoration:none">\u2190 All ' + esc(yr) + ' lessons</a>' +
        '<button class="unl" type="button" id="unlockbtn">' + LOCK_SVG + ' Teacher unlock</button>';
      document.getElementById('unlockbtn').addEventListener('click', function () { openPin(function () { location.reload(); }); });
      return;
    }
    if (future && unlocked()) {
      var tb = document.createElement('div'); tb.className = 'teacherbar';
      tb.innerHTML = '<div class="pill"><span>Teacher view \u00B7 not taught yet</span><button class="lockbtn" type="button">Lock again</button></div>';
      tb.querySelector('button').addEventListener('click', function () { sset(UNLOCK, null); location.reload(); });
      lesson.parentNode.insertBefore(tb, lesson);
    }
    var KEY = 'wb-student:' + document.body.getAttribute('data-page');
    var st = lget(KEY) || {}; st.open = st.open || {}; st.step = st.step || {}; st.pick = st.pick || {};
    function save() { lset(KEY, st); }
    (function () {                                   // Card RN (29.35): the exit ticket's answers wait
      var xs = document.getElementById('exit'), xo = document.body.getAttribute('data-xopen') || '';
      if (!xs || unlocked() || (xo && xo <= today)) return;
      Array.prototype.forEach.call(xs.querySelectorAll('[data-rev]'), function (b) {
        var bx = document.getElementById(b.getAttribute('data-rev')); if (bx) bx.hidden = true;
        b.removeAttribute('data-rev'); b.hidden = true;
      });
      var n = xs.querySelector('.xlock'); if (!n) return;
      n.hidden = false;
      n.querySelector('.xlt').textContent = xo ? 'The answers open on ' + fmt(xo) + ', a week after the lesson.' : 'Your teacher opens the answers.';
      n.querySelector('button').addEventListener('click', function () { openPin(function () { location.reload(); }); });
    })();
    var revs = document.querySelectorAll('[data-rev]'), exs = document.querySelectorAll('[data-steps]'), exq = document.querySelectorAll('[data-steps]:not([data-cstep])'), cfus = document.querySelectorAll('.cfu');
    function progress() {
      var total = revs.length + exq.length + cfus.length, done = 0;
      Array.prototype.forEach.call(revs, function (b) { if (st.open[b.getAttribute('data-rev')]) done++; });
      Array.prototype.forEach.call(exq, function (b) { var id = b.getAttribute('data-steps'); if ((st.step[id] || 0) >= +b.getAttribute('data-n')) done++; });
      Array.prototype.forEach.call(cfus, function (c) { if (st.pick[c.id] && st.pick[c.id] === c.getAttribute('data-key')) done++; });
      var t = document.getElementById('progtext'), f = document.getElementById('progfill');
      if (t) t.textContent = done + ' of ' + total + ' checked';
      if (f) f.style.width = (total ? Math.round(100 * done / total) : 0) + '%';
    }
    Array.prototype.forEach.call(revs, function (b) {
      var id = b.getAttribute('data-rev'), box = document.getElementById(id), label = b.textContent;
      function draw() { var o = !!st.open[id]; box.hidden = !o; b.setAttribute('aria-expanded', o ? 'true' : 'false'); b.textContent = o ? 'Hide answer' : label; }
      b.addEventListener('click', function () { st.open[id] = !st.open[id]; save(); draw(); progress(); });
      draw();
    });
    Array.prototype.forEach.call(exs, function (b) {
      var id = b.getAttribute('data-steps'), n = +b.getAttribute('data-n'), art = document.getElementById(id);
      function draw() {
        var s = st.step[id] || 0;
        Array.prototype.forEach.call(art.querySelectorAll('[data-step]'), function (r) { r.hidden = +r.getAttribute('data-step') > s; });
        b.textContent = s >= n ? 'Start again' : (b.hasAttribute('data-cstep') ? '' : 'What’s the next step? ') + 'Show step ' + (s + 1) + ' of ' + n;
      }
      b.addEventListener('click', function () { var s = st.step[id] || 0; st.step[id] = s >= n ? 0 : s + 1; save(); draw(); progress(); });
      draw();
    });
    Array.prototype.forEach.call(cfus, function (c) {
      var key = c.getAttribute('data-key');
      function draw() {
        var p = st.pick[c.id];
        Array.prototype.forEach.call(c.querySelectorAll('.opt'), function (o) {
          var l = o.getAttribute('data-opt'); o.className = 'opt' + (p === l ? (l === key ? ' right' : ' wrong') : '');
          o.setAttribute('aria-pressed', p === l ? 'true' : 'false');
        });
        Array.prototype.forEach.call(c.querySelectorAll('.fb'), function (f) { f.hidden = f.getAttribute('data-for') !== p; });
      }
      Array.prototype.forEach.call(c.querySelectorAll('.opt'), function (o) {
        o.addEventListener('click', function () { st.pick[c.id] = o.getAttribute('data-opt'); save(); draw(); progress(); });
      });
      draw();
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-hint]'), function (b) {
      var box = document.getElementById(b.getAttribute('data-hint'));
      b.addEventListener('click', function () { box.hidden = !box.hidden; b.setAttribute('aria-expanded', box.hidden ? 'false' : 'true'); b.textContent = box.hidden ? 'Show hint' : 'Hide hint'; });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-more]'), function (b) {
      var box = document.getElementById(b.getAttribute('data-more'));
      b.addEventListener('click', function () { box.hidden = !box.hidden; b.setAttribute('aria-expanded', box.hidden ? 'false' : 'true'); b.textContent = box.hidden ? 'Read more' : 'Show less'; });
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-sq]'), function (b) {      // Card OE (29.28)
      var id = b.getAttribute('data-sq'), box = document.getElementById(id), k = 'wb-support:' + document.body.getAttribute('data-page') + ':' + id;
      function draw(o) { box.hidden = !o; b.setAttribute('aria-expanded', o ? 'true' : 'false'); b.querySelector('.sqc').textContent = o ? '\u25B4' : '\u25BE'; }
      draw(sget(k) === '1');
      b.addEventListener('click', function () { var o = box.hidden; sset(k, o ? '1' : null); draw(o); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.sqb'), function (s) {
      s.addEventListener('click', function () { s.classList.add('open'); s.setAttribute('aria-label', 'Blank, checked'); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.gself'), function (g) {      // Card RN (29.34)
      var wait = (g.getAttribute('data-wait') || '').split(' ').filter(Boolean), seen = {};
      function draw() { wait.forEach(function (id) { if (st.open[id]) seen[id] = 1; }); g.hidden = !wait.every(function (id) { return seen[id]; }); }
      wait.forEach(function (id) { var b = document.querySelector('[data-rev="' + id + '"]'); if (b) b.addEventListener('click', draw); });
      draw();
      Array.prototype.forEach.call(g.querySelectorAll('[data-go]'), function (b) {
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(g.querySelectorAll('[data-go]'), function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          var id = b.getAttribute('data-go'), t = id ? document.getElementById(id) : null, f;
          if (!t) { var s = g.closest('section'); t = s && s.nextElementSibling; while (t && !(t.tagName === 'SECTION')) t = t.nextElementSibling; }
          if (!t) return;
          var tog = id ? document.querySelector('[data-sq="' + id + '"]') : null;
          if (tog) { if (tog.getAttribute('aria-expanded') !== 'true') tog.click(); t = tog.closest('.sq') || tog; f = tog; }
          else { f = t; if (!f.hasAttribute('tabindex')) f.setAttribute('tabindex', '-1'); }
          t.scrollIntoView({ behavior: 'smooth', block: 'start' });
          try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); }
        });
      });
    });
    wireRatings();
    progress();
    return;
  }

  // ================= REVISE (Card MK, 29.20) =================
  if (kind === 'revise') {
    var rdate = document.body.getAttribute('data-date'), rT = todayISO();
    var rmain = document.getElementById('revise'), rlock = document.getElementById('lockscreen');
    var rfuture = !pageOpen() && (!rdate || rdate > rT);
    if (rfuture && !unlocked()) {
      rmain.hidden = true; rlock.hidden = false;
      lockScreen(rlock, 'revision page', rdate ? 'It opens on ' + esc(document.body.getAttribute('data-opens')) + ', after the last lesson it covers.' : 'Its lessons haven’t all got dates yet.');
      return;
    }
    if (rfuture && unlocked()) {
      var rtb = document.createElement('div'); rtb.className = 'teacherbar';
      rtb.innerHTML = '<div class="pill"><span>Teacher view · not all taught yet</span><button class="lockbtn" type="button">Lock again</button></div>';
      rtb.querySelector('button').addEventListener('click', function () { sset(UNLOCK, null); location.reload(); });
      rmain.parentNode.insertBefore(rtb, rmain);
    }
    if (document.getElementById('skbook')) {        // Card SK (29.45): section 2, the quick check and the lesson blocks
      var skb = document.getElementById('skbook'), skT = todayISO(), skU = unlocked(), skY = document.body.getAttribute('data-yk');
      function skAll(s, el) { return Array.prototype.slice.call((el || skb).querySelectorAll(s)); }
      skAll('[data-xopen]').forEach(function (x) {        // 29.35: an exit-ticket answer opens with its lesson's, a week on
        var xo = x.getAttribute('data-xopen');
        if (skU || (xo && xo <= skT)) return;
        x.setAttribute('data-locked', '1');
        skAll('[data-rev]', x).forEach(function (b) { b.hidden = true; b.removeAttribute('data-rev'); });
        var l = x.querySelector('.skxl');
        if (l) { l.hidden = false; l.textContent = xo ? 'The answer opens on ' + fmt(xo) + ', a week after the lesson.' : 'Your teacher opens this answer.'; }
      });
      function skWait() {
        skAll('.skself').forEach(function (g) {
          if (!g.hidden) return;
          var w = (g.getAttribute('data-wait') || '').split(' ').filter(Boolean);
          if (g.parentNode.querySelector('[data-locked]') || (w.length && w.every(function (id) { var e = document.getElementById(id); return e && !e.hidden; }))) g.hidden = false;
        });
      }
      skAll('[data-rev]').forEach(function (b) {
        var box = document.getElementById(b.getAttribute('data-rev')), label = b.textContent;
        b.addEventListener('click', function () { box.hidden = !box.hidden; b.setAttribute('aria-expanded', box.hidden ? 'false' : 'true'); b.textContent = box.hidden ? label : 'Hide answer'; skWait(); });
      });
      skAll('[data-steps]').forEach(function (b) {
        var id = b.getAttribute('data-steps'), n = +b.getAttribute('data-n'), art = document.getElementById(id), s = 0;
        if (!art) return;
        function draw() {
          skAll('[data-step]', art).forEach(function (r) { r.hidden = +r.getAttribute('data-step') > s; });
          b.textContent = s >= n ? 'Start again' : (b.hasAttribute('data-cstep') ? '' : 'What’s the next step? ') + 'Show step ' + (s + 1) + ' of ' + n;
        }
        b.addEventListener('click', function () { s = s >= n ? 0 : s + 1; draw(); });
        draw();
      });
      skAll('[data-hint]').forEach(function (b) {
        var box = document.getElementById(b.getAttribute('data-hint'));
        b.addEventListener('click', function () { box.hidden = !box.hidden; b.setAttribute('aria-expanded', box.hidden ? 'false' : 'true'); b.textContent = box.hidden ? 'Show hint' : 'Hide hint'; });
      });
      skAll('.skmcq').forEach(function (c) {
        var key = c.getAttribute('data-key'), os = skAll('.qro', c);
        os.forEach(function (o) {
          o.addEventListener('click', function () {
            var p = o.getAttribute('data-opt');
            os.forEach(function (x) { var l = x.getAttribute('data-opt'); x.className = 'qro' + (l === p ? (l === key ? ' right' : ' wrong') : ''); x.setAttribute('aria-pressed', l === p ? 'true' : 'false'); });
            skAll('.fb', c).forEach(function (f) { f.hidden = f.getAttribute('data-for') !== p; });
          });
        });
      });
      var rows = skAll('.skq'), nx = skb.querySelector('.sknext'), per = nx ? +nx.getAttribute('data-per') : rows.length, at = 0;
      function skProg() {
        var done = rows.filter(function (r) { return r.hasAttribute('data-res'); }).length;
        var t = document.getElementById('progtext'), f = document.getElementById('progfill');
        if (t) t.textContent = done + ' of ' + rows.length + ' checked';
        if (f) f.style.width = (rows.length ? Math.round(100 * done / rows.length) : 0) + '%';
      }
      function skMark(blk, v) {
        var r = blk && blk.querySelector('.skres'); if (!r) return;
        r.textContent = v === 'y' ? 'Got it' : 'Start here'; r.className = 'skres ' + (v === 'y' ? 'skok' : 'skgo');
      }
      skAll('.skself [data-sk]').forEach(function (b) {
        b.addEventListener('click', function () {
          var g = b.parentNode.parentNode, v = b.getAttribute('data-sk'), q = g.parentNode;
          skAll('[data-sk]', g).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
          if (q.classList.contains('skq')) {
            var blk = document.getElementById(q.getAttribute('data-b'));
            q.setAttribute('data-res', v); skMark(blk, v); if (blk && v === 'n') blk.open = true; skProg(); return;
          }
          var t = document.getElementById(b.getAttribute('data-go') || '');
          if (!t) return;
          if (t.tagName === 'DETAILS') t.open = true;
          if (!t.hasAttribute('tabindex')) t.setAttribute('tabindex', '-1');
          t.scrollIntoView({ behavior: 'smooth', block: 'start' });
          try { t.focus({ preventScroll: true }); } catch (e) { t.focus(); }
        });
      });
      skAll('.skanother').forEach(function (b) {
        var box = b.parentNode, a = box.querySelector('.skc1'), z = box.querySelector('.skc2'), l = b.textContent;
        b.addEventListener('click', function () { var two = z.hidden; z.hidden = !two; a.hidden = two; b.textContent = two ? 'Back to the first set' : l; b.setAttribute('aria-pressed', two ? 'true' : 'false'); });
      });
      function skShow() {
        rows.forEach(function (r, i) { r.hidden = i < at || i >= at + per; });
        var s = skb.querySelector('.skset');
        if (s) s.textContent = 'Questions ' + (at + 1) + ' to ' + Math.min(at + per, rows.length) + ' of ' + rows.length;
        if (nx) nx.textContent = at + per >= rows.length ? 'Back to the first ten' : 'Next ten';
      }
      if (nx) nx.addEventListener('click', function () { at = at + per >= rows.length ? 0 : at + per; skShow(); var c = document.getElementById('skck'); if (c) c.scrollIntoView(); });
      // what the student said on the lesson pages (29.21): 'Not yet' first, else 'Nearly' -- those blocks marked Start here
      var rated = Ratings.year(skY), notYet = [], nearly = [], said = document.getElementById('rvsaid'), blkOf = {};
      skAll('.skb').forEach(function (blk) { var l = blk.getAttribute('data-lid'), xk = xkeys(blk.getAttribute('data-ext')), w = worstCore(rated[l] || {}, xk); blkOf[l] = blk;
        var wx = worstExt(rated[l] || {}, xk);                      // Card UJ (29.59): an Extension rating marks and opens the optional block
        if (wx === 'not' || wx === 'nearly') {
          var xb = blk.querySelector('.skext') || blk.querySelector('.skin'), xl = document.createElement('p');
          xl.className = 'rvxsaid'; xl.innerHTML = 'You said \u2018' + RATING_WORD[wx] + '\u2019 on the extension in ' + esc(l);
          if (xb) { xb.insertBefore(xl, xb.querySelector('.skextin') || xb.firstChild); if (xb.tagName === 'DETAILS') xb.open = true; }
          blk.open = true;
        } if (w === 'not') notYet.push(l); else if (w === 'nearly') nearly.push(l); });
      var first = notYet.length ? notYet : nearly;
      if (said && first.length) {
        said.hidden = false; if (!notYet.length) said.className = 'rvsaid rvnear';
        var ls = first.map(function (l) { return '<a href="#' + blkOf[l].id + '">' + esc(l) + '</a>'; });
        said.innerHTML = 'You said ‘' + (notYet.length ? 'Not yet' : 'Nearly') + '’ on ' + (ls.length > 1 ? ls.slice(0, -1).join(', ') + ' and ' + ls[ls.length - 1] : ls[0]) +
          ' — start there: ' + (ls.length === 1 ? 'its lesson is' : 'their lessons are') + ' marked below.';
        first.forEach(function (l) { skMark(blkOf[l], 'n'); });
      }
    (function () {
      var tj = document.getElementById('nytry'); if (!tj || !notYet.length) return;
      var T; try { T = JSON.parse(tj.textContent); } catch (e) { return; }
      var rows = notYet.filter(function (l) { return T[l]; }).map(function (l) {
        return '<div class="nytry"><span class="nytl">Try these first for ' + esc(l) + ':</span>' + T[l].map(function (r) {
          return '<a href="' + esc(r[0]) + '"><span class="nytag">' + esc(r[1]) + '</span> ' + esc(r[2]) + ' ' + esc(r[3]) + '</a>';
        }).join('') + '</div>';
      });
      if (rows.length) said.insertAdjacentHTML('beforeend', rows.join(''));
    })();
      skShow(); skProg(); skWait();
      return;
    }
    var N = +document.body.getAttribute('data-n') || 10, yk = document.body.getAttribute('data-yk');
    var lids = (document.body.getAttribute('data-lids') || '').split(',');
    var list = document.getElementById('rvlist'), pool = Array.prototype.slice.call(list.querySelectorAll('.rvi'));
    var shown = [], seen = {}, rst = { open: {}, pick: {} };
    // what the student said: 'Not yet' first, else 'Nearly' (worst rating per lesson, from the storage module)
    var rated = Ratings.year(yk), notYet = [], nearly = [];
    var xm = {}; (document.body.getAttribute('data-xk') || '').split(';').forEach(function (e) { var q = e.split('='); if (q[1]) xm[q[0]] = xkeys(q[1]); });   // Card UJ (29.59)
    lids.forEach(function (l) { var w = worstCore(rated[l] || {}, xm[l]); if (w === 'not') notYet.push(l); else if (w === 'nearly') nearly.push(l); });
    var have = {}; pool.forEach(function (it) { have[it.getAttribute('data-lid')] = 1; });
    notYet = notYet.filter(function (l) { return have[l]; }); nearly = nearly.filter(function (l) { return have[l]; });
    var first = notYet.length ? notYet : nearly, said = document.getElementById('rvsaid');
    function andList(a) { var s = a.map(function (l) { return '<a translate="no" class="notranslate" href="' + esc(l) + '.html">' + esc(l) + '</a>'; }); return s.length > 1 ? s.slice(0, -1).join(', ') + ' and ' + s[s.length - 1] : s[0]; }
    if (first.length) {
      said.hidden = false; if (!notYet.length) said.className = 'rvsaid rvnear';
      said.innerHTML = 'You said ‘' + (notYet.length ? 'Not yet' : 'Nearly') + '’ on ' + andList(first) + ' — start there. ' +
        (first.length === 1 ? 'Its questions come first.' : 'Their questions come first.');
    }
    (function () {
      var tj = document.getElementById('nytry'); if (!tj || !notYet.length) return;
      var T; try { T = JSON.parse(tj.textContent); } catch (e) { return; }
      var rows = notYet.filter(function (l) { return T[l]; }).map(function (l) {
        return '<div class="nytry"><span class="nytl">Try these first for ' + esc(l) + ':</span>' + T[l].map(function (r) {
          return '<a href="' + esc(r[0]) + '"><span class="nytag notranslate" translate="no">' + esc(r[1]) + '</span> ' + esc(r[2]) + ' ' + esc(r[3]) + '</a>';
        }).join('') + '</div>';
      });
      if (rows.length) said.insertAdjacentHTML('beforeend', rows.join(''));
    })();
    function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
    // interleave: one item from each lesson in turn (the lessons in a fresh random order each round)
    function interleave(items, k) {
      var by = {}, ls = [];
      shuffle(items.slice()).forEach(function (it) { var l = it.getAttribute('data-lid'); if (!by[l]) { by[l] = []; ls.push(l); } by[l].push(it); });
      var out = [];
      while (out.length < k) {
        var any = false;
        shuffle(ls).forEach(function (l) { if (out.length < k && by[l].length) { out.push(by[l].shift()); any = true; } });
        if (!any) break;
      }
      return out;
    }
    function draw() {
      var fresh = pool.filter(function (it) { return !seen[it.id]; });
      if (fresh.length < Math.min(N, pool.length)) { seen = {}; fresh = pool.slice(); }
      var pri = fresh.filter(function (it) { return first.indexOf(it.getAttribute('data-lid')) >= 0; });
      var others = fresh.filter(function (it) { return first.indexOf(it.getAttribute('data-lid')) < 0; });
      // the lessons rated low come first, up to 6 of the 10 while other lessons have questions, so the set still mixes
      var take = interleave(pri, others.length ? Math.min(6, N) : N);
      take = take.concat(interleave(others, N - take.length));
      if (take.length < N) take = take.concat(interleave(fresh.filter(function (it) { return take.indexOf(it) < 0; }), N - take.length));
      pool.forEach(function (it) { it.hidden = true; });
      shown = take;
      take.forEach(function (it, i) {
        seen[it.id] = 1;
        delete rst.pick[it.id];
        Array.prototype.forEach.call(it.querySelectorAll('[data-rev]'), function (b) { delete rst.open[b.getAttribute('data-rev')]; });
        it.querySelector('.rvn').textContent = (i + 1) + '.';
        list.appendChild(it); it.hidden = false;
        drawItem(it);
      });
      rprogress();
    }
    function drawItem(it) {
      Array.prototype.forEach.call(it.querySelectorAll('[data-rev]'), function (b) {
        var id = b.getAttribute('data-rev'), o = !!rst.open[id];
        document.getElementById(id).hidden = !o; b.setAttribute('aria-expanded', o ? 'true' : 'false'); b.textContent = o ? 'Hide answer' : 'Show answer';
      });
      if (it.classList.contains('cfu')) {
        var key = it.getAttribute('data-key'), p = rst.pick[it.id];
        Array.prototype.forEach.call(it.querySelectorAll('.opt'), function (o) {
          var l = o.getAttribute('data-opt'); o.className = 'opt' + (p === l ? (l === key ? ' right' : ' wrong') : '');
          o.setAttribute('aria-pressed', p === l ? 'true' : 'false');
        });
        Array.prototype.forEach.call(it.querySelectorAll('.fb'), function (f) { f.hidden = f.getAttribute('data-for') !== p; });
      }
    }
    function rprogress() {
      var done = 0;
      shown.forEach(function (it) {
        if (it.classList.contains('cfu')) { if (rst.pick[it.id] && rst.pick[it.id] === it.getAttribute('data-key')) done++; }
        else {          // Card NG: an item is checked once EVERY answer in it is shown (a Checkpoint card has one per part)
          var bs = it.querySelectorAll('[data-rev]'), all = bs.length > 0;
          Array.prototype.forEach.call(bs, function (b) { if (!rst.open[b.getAttribute('data-rev')]) all = false; });
          if (all) done++;
        }
      });
      var t = document.getElementById('progtext'), f = document.getElementById('progfill');
      if (t) t.textContent = done + ' of ' + shown.length + ' checked';
      if (f) f.style.width = (shown.length ? Math.round(100 * done / shown.length) : 0) + '%';
    }
    pool.forEach(function (it) {
      Array.prototype.forEach.call(it.querySelectorAll('[data-rev]'), function (b) {
        b.addEventListener('click', function () { var id = b.getAttribute('data-rev'); rst.open[id] = !rst.open[id]; drawItem(it); rprogress(); });
      });
      Array.prototype.forEach.call(it.querySelectorAll('.opt'), function (o) {
        o.addEventListener('click', function () { rst.pick[it.id] = o.getAttribute('data-opt'); drawItem(it); rprogress(); });
      });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.rvmore'), function (b) {
      b.addEventListener('click', function () { draw(); var bk = document.getElementById('rxbook'); if (bk) bk.scrollIntoView(); else window.scrollTo(0, 0); });
    });
    draw();
    return;
  }

  // ================= HOME =================
  function lessonsOf(y) { var out = []; y.topics.forEach(function (t) { t.lessons.forEach(function (l) { out.push({ id: l[0], title: l[1], date: l[2], topic: t.title, tn: t.n, soon: !!l[3], extra: !!l[4] }); }); }); return out; }
  // Card PJ (21.10 (s)): Y12's topics are in term-then-topic order, so two teachers' lessons interleave in date; the latest and
  // catch-up lessons are the latest by DATE (a stable sort: a year already in date order is unchanged)
  function byDate(ls) { return ls.map(function (l, i) { return [l, i]; }).sort(function (a, b) { return a[0].date < b[0].date ? -1 : a[0].date > b[0].date ? 1 : a[1] - b[1]; }).map(function (x) { return x[0]; }); }
  var tl = document.getElementById('todaylab'); if (tl) tl.textContent = 'Today \u00B7 ' + fmt(todayISO());
  if (kind === 'home') {
    var yds = JSON.parse(document.getElementById('homedata').textContent), T = todayISO();
    document.getElementById('tiles').innerHTML = yds.map(function (y) {
      var ls = lessonsOf(y), tds = ls.filter(function (l) { return l.date === T; }), td = tds[0];   // Card UJ (29.57): every lesson dated today
      var past = byDate(ls.filter(function (l) { return l.date && l.date < T; })), last = td || past[past.length - 1];
      return '<a class="tile" href="' + y.key + '/index.html"><span class="big notranslate" translate="no">' + esc(y.short) + '</span><span class="nm">' + esc(y.name) + '</span>' +
        '<span class="foot"><span class="tk">' + (td ? 'TODAY' : 'LATEST') + '</span><span class="tl">' + (tds.length > 1 ? tds.map(function (l) { return esc(l.id + '  ' + l.title); }).join('<br>') : (last ? esc(last.id + '  ' + last.title) : 'No lessons yet')) + '</span></span></a>';
    }).join('');
    return;
  }

  // ================= YEAR =================
  if (kind === 'year') {
    var Y = JSON.parse(document.getElementById('yeardata').textContent), view = document.getElementById('yearview');
    var expanded = {};
    function render() {
      var T = todayISO(), un = unlocked(), yo = yearOpen(Y.key), ls = lessonsOf(Y);
      var tds = ls.filter(function (l) { return l.date === T; }), td = tds[0], past = byDate(ls.filter(function (l) { return l.date && l.date < T; }));
      var feature = td || past[past.length - 1] || null;
      var feats = tds.length ? tds : (feature ? [feature] : []);       // Card UJ (29.57): one red box for each lesson dated today
      var recent = past.slice(-4).reverse();
      var curTopic = feature ? feature.tn : (Y.topics[0] ? Y.topics[0].n : null);
      var h = '<div style="padding-top:28px"><a class="back" href="../index.html">\u2190 Change year</a></div>';
      h += '<section class="yhead"><div><div class="yk">' + esc(Y.name) + ' \u00B7 Maths</div><h1>' + esc(Y.short) + ' lessons</h1></div>' +
        '<div class="yside">' + LOGO_IMG + (un ? '<div class="pill"><span>Teacher view \u00B7 every lesson open</span><button class="lockbtn" type="button" id="relock">Lock again</button></div>'
            : '<button class="unl" type="button" id="openpin">' + LOCK_SVG + ' Teacher unlock</button>') + '</div></section>';
      h += '<div class="feat' + (feats.length > 1 ? ' feat2' : '') + '">';
      if (feats.length) feats.forEach(function (f) { h += '<a class="today" href="' + esc(f.id) + '.html"><span class="tk">' + (td ? 'TODAY\u2019S LESSON' : 'LATEST LESSON') + '</span>' +
        '<span class="tid">' + esc(f.id) + ' \u00B7 ' + esc(f.topic) + '</span><span class="tt">' + esc(f.title) + '</span><span class="go">Open lesson \u2192</span></a>'; });
      else h += '<div class="today"><span class="tk">FIRST LESSON</span><span class="tt">Not taught yet</span></div>';
      h += '<div class="catch"><span class="ck">CATCH UP</span>' + (recent.length ? recent.map(function (r) {
        return '<a class="crow" href="' + esc(r.id) + '.html"><span class="i"><span translate="no" class="notranslate">' + esc(r.id) + '</span>' + '</span><span class="t">' + esc(r.title) + '</span><span class="w">' + fmt(r.date) + '</span></a>';
      }).join('') : '<span class="w">Nothing to catch up on yet.</span>') + '</div></div>';
      (function () {                                 // Card RN (29.36): this week's retrieval homework
        var hw = (Y.hw || []).filter(function (w) { return w[1] <= T; }).pop();
        if (hw && hw[2] >= T) h += '<div class="hwline"><span class="hwk">HOMEWORK</span><span class="hwt">Retrieval Homework Week ' + hw[0] + ', due ' + fmt(hw[2]) + '</span></div>';
      })();
      h += '<h2 class="yh2">The year, topic by topic</h2><div class="topics">';
      var rated = Ratings.year(Y.key);                 // Card MK: the student's own ratings, this device only
      // Card RC (OLE, 27 Nov 2026, 19:59/20:00): a topic number that carries a year part (only Year 12's, which mixes
      // 12 and 13 chapters: "12.P1", "13.P1") is stacked -- the year small on top, the topic at full size, no dot.
      function badgeN(n) { n = String(n); var k = n.indexOf('.'); return k < 0 ? esc(n)
        : '<span class="bst"><span class="bk">' + esc(n.slice(0, k)) + '</span><span class="bn">' + esc(n.slice(k + 1)) + '</span></span>'; }
      function rvOpen(d) { return un || yo || (d && d <= T); }
      Y.topics.forEach(function (t, ti) {
        (Y.hts || []).forEach(function (ht) {          // Card MK: "Revise this half term" heads its half term's topics
          if (ht.t !== ti) return;
          h += '<div class="hth"><span class="htl">' + esc(ht.name) + '</span>' + (ht.rv ? (rvOpen(ht.rvd)
            ? '<a class="rvh" href="' + esc(ht.rv) + '">Revise this half term →</a>'
            : '<span class="rvh off">Revise this half term: opens ' + (ht.rvd ? fmt(ht.rvd) : 'when it’s taught') + '</span>') : '') + '</div>';
        });
        var states = t.lessons.map(function (l) { return l[4] ? 'extra' : (!l[2] ? 'future' : (l[2] < T ? 'done' : (l[2] === T ? 'today' : 'future'))); });
        var core = states.filter(function (s) { return s !== 'extra'; }), firstD = (t.lessons.filter(function (l) { return !l[4]; })[0] || t.lessons[0])[2];
        var allF = core.every(function (s) { return s === 'future'; }), allD = core.every(function (s) { return s === 'done'; });
        var ex = expanded[ti] !== undefined ? expanded[ti] : (t.n === curTopic);
        var allX = !core.length;                       // Card NS Part 0: a topic of Extras only (12B's other chapters)
        var sub = t.lessons.length + (t.lessons.length === 1 ? ' lesson' : ' lessons') + ' \u00B7 ' + (allX ? 'Extra' : (allD ? 'done' : (allF ? 'starts ' + fmt(firstD) : 'in progress')));
        var nNot = t.lessons.filter(function (l) { return worstCore(rated[l[0]] || {}, xkeys(l[7])) === 'not'; }).length;   // Card MK
        if (nNot) sub += ' \u00B7 <span class="rtsum">' + nNot + ' Not yet</span>';
        var badge = allX ? 'b-done' : (allF && !un && !yo ? 'b-future' : (allD ? 'b-done' : 'b-now'));
        h += '<div class="tp"><div class="tph"><button class="tprow" type="button" data-t="' + ti + '" aria-expanded="' + ex + '"><span translate="no" class="notranslate badge ' + badge + '">' + badgeN(t.n) + '</span>' +
          '<span class="tpt"><span class="a' + (allF && !un && !yo && !allX ? ' mute' : '') + (t.ic ? ' hasic' : '') + '">' + (t.ic ? '<svg class="tic" viewBox="0 0 48 48" aria-hidden="true" focusable="false"><use href="#ic-' + esc(t.ic) + '"/></svg><span>' + esc(t.title) + '</span>' : esc(t.title)) + '</span><span class="b">' + sub + '</span></span>' +
          '<span class="pips">' + core.map(function (s) { return '<span class="pip ' + (s === 'done' ? 'done' : (s === 'today' ? 'now' : '')) + '"></span>'; }).join('') + '</span>' +
          '<span class="chev">' + (ex ? '\u2212' : '+') + '</span></button>' +
          (t.rv && rvOpen(t.rvd) ? '<a class="rvl" href="' + esc(t.rv) + '" aria-label="Revise topic ' + esc(t.n) + '">Revise</a>' : '') + '</div>';
        function rpip(lid, xs) { var w = worstCore(rated[lid] || {}, xkeys(xs)); return w ? '<span class="rtpip rt-' + w + '" role="img" aria-label="You said: ' + RATING_WORD[w] + '" title="You said: ' + RATING_WORD[w] + '"></span>' : ''; }
        if (ex) {
          h += '<div class="lsn">' + t.lessons.map(function (l, i) {
            var s = states[i], open = s !== 'future' || un || yo;
            if (s === 'extra') return '<a class="lrow" href="' + esc(l[0]) + '.html"><span class="i"><span translate="no" class="notranslate">' + esc(l[0]) + '</span>' + '</span><span class="t">' + esc(l[1]) + '</span><span class="w">' + (l[5] ? '' : 'Extra') + '</span>' +
              '<span class="chip ' + ((l[5] || '').indexOf('Core') === 0 ? 'c-open' : 'c-extra') + '">' + esc(l[5] || 'Extra — not assessed') + '</span></a>';
            if (open) return '<a class="lrow" href="' + esc(l[0]) + '.html"><span class="i"><span translate="no" class="notranslate">' + esc(l[0]) + '</span>' + rpip(l[0], l[7]) + '</span><span class="t">' + esc(l[1]) + '</span><span class="w">' + fmt(l[2]) + (l[6] ? ' \u00B7 ' + esc(l[6]) : '') + '</span>' +
              '<span class="chip ' + (l[3] ? 'c-soon' : (s === 'today' ? 'c-today' : (s === 'done' ? 'c-done' : 'c-open'))) + '">' + (l[3] ? 'Coming soon' : (s === 'today' ? 'Today' : (s === 'done' ? 'Done' : 'Open'))) + '</span></a>';
            return '<button class="lrow shut" type="button" data-lock="' + esc(l[0]) + '"><span class="i"><span translate="no" class="notranslate">' + esc(l[0]) + '</span>' + '</span><span class="t">' + esc(l[1]) + '</span><span class="w">' + fmt(l[2]) + '</span>' +
              '<span class="c-lock">' + LOCK_SVG + 'Locked</span></button>';
          }).join('') + '</div>';
        }
        h += '</div>';
      });
      h += '</div>';
      view.innerHTML = h;
      Array.prototype.forEach.call(view.querySelectorAll('.tprow'), function (b) {
        b.addEventListener('click', function () { var i = +b.getAttribute('data-t'); expanded[i] = b.getAttribute('aria-expanded') !== 'true'; render(); });
      });
      Array.prototype.forEach.call(view.querySelectorAll('[data-lock], #openpin'), function (b) {
        b.addEventListener('click', function () { openPin(render); });
      });
      var rl = document.getElementById('relock'); if (rl) rl.addEventListener('click', function () { sset(UNLOCK, null); render(); });
    }
    render();
  }
})();
/* Card LI (conventions 29.19): only a cell STILL wider than its card after breaking scrolls, and only sideways. Its
   content is wrapped in .hx (overflow-x:auto, overflow-y:hidden, padded); a cell that fits again is unwrapped. Watched
   with a ResizeObserver, so a revealed step, a shown answer and a rotated phone are each measured when they appear. */
(function () {
  'use strict';
  var SEL = '.lg .l, .lg .r, .lg .w, .al .alr, .ans, .tq > .q, .gq > .q, .pq > div:first-child, .xq > div, .opt';
  var cells = document.querySelectorAll(SEL);
  var runs = document.querySelectorAll('.rnr');   // Card SE (29.39)
  if (!cells.length && !runs.length && !document.querySelector('math')) return;
  function blocks(r) {
    var out = [], a = r.parentElement;
    while (a && a !== document.documentElement) { if (getComputedStyle(a).display.indexOf('inline') !== 0) out.push(a); a = a.parentElement; }
    return out;
  }
  function past(r) {               // Card SE: the run sticks out of the window or of any box it sits in
    var q = r.getBoundingClientRect();
    if (!q.width) return false;
    if (q.right > document.documentElement.clientWidth + 1 || q.left < -1) return true;
    var bs = blocks(r);
    for (var i = 0; i < bs.length; i++) {
      var b = bs[i], br = b.getBoundingClientRect(), cs = getComputedStyle(b);
      if (!br.width) continue;
      if (q.right > br.right - parseFloat(cs.borderRightWidth) - parseFloat(cs.paddingRight) + 1 ||
          q.left < br.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft) - 1) return true;
    }
    return false;
  }
  var ledgers = document.querySelectorAll('.steps.lg'), optsets = document.querySelectorAll('.opts');
  function over(c) { return c.clientWidth > 0 && c.scrollWidth > c.clientWidth + 1; }
  function unwrap(c) {
    var w = c.firstElementChild;
    if (w && w.classList.contains('hx') && c.childNodes.length === 1) { while (w.firstChild) c.insertBefore(w.firstChild, w); c.removeChild(w); }
  }
  var ROWSTACK = 1 === 1;
  function wraps(l) {               // the left side's maths pieces sit on more than one line
    if (!l.offsetParent) return false;
    var m = l.querySelectorAll('math');
    if (m.length < 2) return false;
    var a = m[0].getBoundingClientRect(), b = m[m.length - 1].getBoundingClientRect();
    return b.top >= a.bottom - 2;
  }
  function any(root, sel) { var a = root.querySelectorAll(sel); for (var i = 0; i < a.length; i++) if (over(a[i])) return true; return false; }

  // Card TC (29.52, D337): grow a row, then break the maths, before anything scrolls
  var TCREL = '=≈≠<>≤≥⇒⇔→≡∴', TCPM = '+−±∓', TCMD = '×÷·', TCCLOSE = ')]}|!%′″', ZW = '\u200B';
  var tcDone = [], tcBox = null;
  function tcMo(e) { return e && e.localName === 'mo' ? e.textContent.trim() : null; }
  function tcRect(m) {              // m with the punctuation a `.mp` binds to it (KS S4): the bound unit is what must fit
    var h = m.parentElement;
    if (!h || !h.classList.contains('mp')) return m.getBoundingClientRect();
    var ms = h.querySelectorAll('math'), r = document.createRange();
    r.setStartBefore(m === ms[0] ? h.firstChild : m);
    r.setEndAfter(m === ms[ms.length - 1] ? h.lastChild : m);
    return r.getBoundingClientRect();
  }
  function tcPast(m) {              // m sticks out of the window or out of the content of any block box it sits in
    var q = tcRect(m);
    if (!q.width) return false;
    if (q.right > document.documentElement.clientWidth + 1 || q.left < -1) return true;
    for (var a = m.parentElement; a && a !== document.documentElement; a = a.parentElement) {
      var c = tcBox.get(a);
      if (c === undefined) {
        var cs = getComputedStyle(a);
        if (cs.display.indexOf('inline') === 0 || cs.display === 'contents') c = null;
        else {
          var br = a.getBoundingClientRect();
          var pad = a.classList.contains('opt') ? 0 : 1;   // an option button's padding is its own slack (Card LI's over())
          c = br.width ? [br.left + parseFloat(cs.borderLeftWidth) + pad * parseFloat(cs.paddingLeft),
                          br.right - parseFloat(cs.borderRightWidth) - pad * parseFloat(cs.paddingRight)] : null;
        }
        tcBox.set(a, c);
      }
      if (c && (q.right > c[1] + 1 || q.left < c[0] - 1)) return true;
    }
    return false;
  }
  function tcKids(m) {
    var k = m.children;
    return (k.length === 1 && k[0].localName === 'mrow') ? tcKids(k[0]) : Array.prototype.slice.call(k);
  }
  function tcCuts(kids, lv) {       // where a piece may start: before a depth-0 sign (lv 1-3), after a list's comma (lv 4),
                                    // between two bracketed factors (lv 5)
    var cuts = [], st = [], bars = 0;
    for (var i = 0; i < kids.length; i++) {
      var t = tcMo(kids[i]);
      if (t === null) continue;
      if (t === '(' || t === '[' || t === '{') {
        if (lv === 5 && !st.length && i && (tcMo(kids[i - 1]) === ')' || kids[i - 1].localName === 'msup')) cuts.push(i);
        st.push(t); continue;
      }
      if (t === ')' || t === ']' || t === '}') { st.pop(); continue; }
      if (t === '|') { bars ^= 1; continue; }
      if (bars) continue;
      if (lv === 4) {
        if (t === ',' && st.length <= 1) {
          var n = i + 1;
          while (n < kids.length && kids[n].localName === 'mspace') n++;
          if (n < kids.length) cuts.push(n);
        }
        continue;
      }
      if (st.length || !i) continue;
      var p = tcMo(kids[i - 1]), bin = p === null || TCCLOSE.indexOf(p) >= 0;
      if ((lv === 1 && TCREL.indexOf(t) >= 0) || (lv === 2 && bin && TCPM.indexOf(t) >= 0) ||
          (lv === 3 && bin && TCMD.indexOf(t) >= 0)) cuts.push(i);
    }
    return cuts;
  }
  function tcPieces(m, lv) {        // m cut at level lv, as new <math> pieces; null if it has no such place
    if (!t1(m)) return null;
    var kids = tcKids(m), cuts = tcCuts(kids, lv), out = [], s = 0;
    if (!cuts.length) return null;
    cuts.push(kids.length);
    for (var j = 0; j < cuts.length; j++) {
      var p = m.cloneNode(false), i;
      p.removeAttribute('id');
      for (i = s; i < cuts[j]; i++) p.appendChild(kids[i].cloneNode(true));
      var f = p.firstElementChild, l = p.lastElementChild;
      if (j && tcMo(f) !== null && !f.hasAttribute('form')) f.setAttribute('form', 'infix');
      if (j < cuts.length - 1 && tcMo(l) === ',' && !l.hasAttribute('form')) l.setAttribute('form', 'infix');
      p.classList.remove('tcpa'); p.classList.remove('tcpz'); p.classList.add('tcp');
      out.push(p); s = cuts[j];
    }
    return out;
  }
  function t1(m) { return m.getAttribute('display') !== 'block'; }
  function tcEnds(ps) {             // the outer ends of a cut line keep their context's padding
    for (var i = 0; i < ps.length; i++) {
      if (!ps[i].previousElementSibling || ps[i].previousElementSibling.localName !== 'math') ps[i].classList.add('tcpa');
      if (!ps[i].nextElementSibling || ps[i].nextElementSibling.localName !== 'math') ps[i].classList.add('tcpz');
    }
  }
  function tcPut(m, ps) {           // ps in m's place, joined by zero-width spaces
    var par = m.parentNode;
    for (var i = 0; i < ps.length; i++) {
      if (i) par.insertBefore(document.createTextNode(ZW), m);
      par.insertBefore(ps[i], m);
    }
    par.removeChild(m);
  }
  function tcCut(m, lv) {           // a top-level <math>: its run (span.tcr, or the cut copy of its .mp) replaces it
    var ps = tcPieces(m, lv);
    if (!ps) return null;
    var host = m.parentElement, unit = m, run;
    if (host && host.classList.contains('mp') && !host.classList.contains('tcr')) {
      unit = host; run = host.cloneNode(true); run.classList.add('tcr');
      var mm = run.querySelector('math'); tcPut(mm, ps);
    } else {
      run = document.createElement('span'); run.className = 'tcr';
      run.appendChild(m.cloneNode(true)); tcPut(run.firstChild, ps);
    }
    unit.parentNode.replaceChild(run, unit);
    tcDone.push([run, unit]);
    return run;
  }
  function tcUndo() {
    for (var i = tcDone.length - 1; i >= 0; i--) { var d = tcDone[i]; if (d[0].parentNode) d[0].parentNode.replaceChild(d[1], d[0]); }
    tcDone = [];
    var a = document.querySelectorAll('.tcfl');
    for (i = 0; i < a.length; i++) a[i].classList.remove('tcfl');
  }
  function tcFit() {
    var i, j, lv;
    tcBox = new Map();
    var rows = document.querySelectorAll('.steps.lg .step'), grids = document.querySelectorAll('.al'), grow = [];
    for (i = 0; i < rows.length; i++) if (any(rows[i], '.l, .r')) grow.push(rows[i]);
    for (i = 0; i < grids.length; i++) if (any(grids[i], '.all, .alr')) grow.push(grids[i]);
    for (i = 0; i < grow.length; i++) grow[i].classList.add('tcfl');
    tcBox = new Map();
    var ms = document.querySelectorAll('math'), todo = [];
    for (i = 0; i < ms.length; i++) {
      var m = ms[i];
      if (m.parentElement.closest('math, .rnr, .e, .ale') || !t1(m)) continue;
      if (tcPast(m)) todo.push(m);
    }
    for (i = 0; i < todo.length; i++) {          // each level cuts only the pieces the level before left too wide
      var cur = [todo[i]], top = true;
      for (lv = 1; lv <= 5 && cur.length; lv++) {
        var next = [];
        for (j = 0; j < cur.length; j++) {
          var p = cur[j], ps;
          if (top) {
            var run = tcCut(p, lv);
            if (!run) { next.push(p); continue; }
            ps = Array.prototype.slice.call(run.querySelectorAll('math.tcp'));
          } else {
            ps = tcPieces(p, lv);
            if (!ps) { next.push(p); continue; }
            tcPut(p, ps);
          }
          tcEnds(ps);
          tcBox = new Map();
          for (var k = 0; k < ps.length; k++) if (tcPast(ps[k])) next.push(ps[k]);
          top = false;
        }
        cur = next;
      }
    }
  }
  function run() {
    queued = null;
    var i;
    // start from the authored layout, then: 1. break (stack a ledger, one option per row), 2. scroll what still overflows
    for (i = 0; i < cells.length; i++) unwrap(cells[i]);
    tcUndo();
    for (i = 0; i < ledgers.length; i++) ledgers[i].classList.remove('lstk');
    var lw = document.querySelectorAll('.steps.lg .step.lwr');
    for (i = 0; i < lw.length; i++) lw[i].classList.remove('lwr');
    for (i = 0; i < optsets.length; i++) optsets[i].classList.remove('wjs');
    for (i = 0; i < runs.length; i++) runs[i].classList.remove('rnwr');
    for (i = 0; i < ledgers.length; i++) if (any(ledgers[i], '.l, .r, .w')) ledgers[i].classList.add('lstk');
    if (ROWSTACK) {                 // Card MQ (7.44 (bb1)): a wrapping left side stacks the row, never wraps beside it
      for (i = 0; i < ledgers.length; i++) {
        var ls = ledgers[i].querySelectorAll('.step > .l'), j;
        for (j = 0; j < ls.length; j++) if (wraps(ls[j])) { ledgers[i].classList.add('lstk'); break; }
        if (!ledgers[i].classList.contains('lstk')) continue;
        for (j = 0; j < ls.length; j++) if (wraps(ls[j])) ls[j].parentNode.classList.add('lwr');
      }
    }
    for (i = 0; i < optsets.length; i++) if (!optsets[i].classList.contains('wide') && any(optsets[i], '.opt')) optsets[i].classList.add('wjs');
    var wide = [];                  // Card SE (29.39): a word-form P( ) still past its box wraps at its spaces
    for (i = 0; i < runs.length; i++) if (past(runs[i])) wide.push(runs[i]);
    for (i = 0; i < wide.length; i++) wide[i].classList.add('rnwr');
    tcFit();
    for (i = 0; i < cells.length; i++) {
      var c = cells[i];
      if (!over(c)) continue;
      var w = document.createElement('div'); w.className = 'hx';
      while (c.firstChild) w.appendChild(c.firstChild);
      c.appendChild(w);
    }
  }
  var queued = null;
  function soon() { if (!queued) queued = window.requestAnimationFrame(run); }
  if (window.ResizeObserver) { var ro = new ResizeObserver(soon); for (var i = 0; i < cells.length; i++) ro.observe(cells[i]);
    for (i = 0; i < runs.length; i++) { var rb = blocks(runs[i])[0]; if (rb) ro.observe(rb); } }
  window.addEventListener('resize', soon);
  document.addEventListener('toggle', soon, true);   // Card TC: a <details> opened
  window.addEventListener('load', soon);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(soon);
  soon();
})();

// ---- Card RK / Card QR (29.33): QUICK REVISE. Nothing is stored but a best score (try/catch). Card QR: no button
// letters, a 2x2 grid (one per row when an option would not fit half the card), a pip per question, tick and cross badges.
(function () {
  var box = document.getElementById('qr');
  if (!box) return;
  var all; try { all = JSON.parse(box.querySelector('.qrdata').textContent); } catch (e) { return; }
  if (!all || !all.length) return;
  var N = Math.min(parseInt(box.getAttribute('data-n'), 10) || 10, all.length), KEY = 'wb-qr-' + box.getAttribute('data-tid');
  var q = function (s) { return box.querySelector(s); };
  var figEl = q('.qrfig'), stemEl = q('.qrstem'), optsEl = q('.qropts'), fbEl = q('.qrfb'), nextEl = q('.qrnext'), playEl = q('.qrplay'), endEl = q('.qrend');
  var pipsEl = q('.qrplay .qrpips'), sumEl = q('.qrsum');
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var TICK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3.2L13 4.8" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var CROSS = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4.2 4.2l7.6 7.6M11.8 4.2l-7.6 7.6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>';
  var LENS = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12.6 12.6l4.6 4.6M8.5 6v5M6 8.5h5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg>';
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function best(v) { try { if (v === undefined) return parseInt(window.localStorage.getItem(KEY), 10); window.localStorage.setItem(KEY, String(v)); } catch (e) {} return NaN; }
  var deck = [], set = [], k = 0, score = 0, res = [];

  // Card VQ (29.62): the questions this student has got wrong on this topic, by key; page memory when storage throws
  var MKEY = 'wb-qr-miss-' + box.getAttribute('data-tid'), missMem = null, wrongs = [], rv = 0;
  function missed() { if (missMem) return missMem; try { var v = JSON.parse(window.localStorage.getItem(MKEY) || '[]'); if (Array.isArray(v)) return v; } catch (e) {} return missMem = []; }
  function missSave(a) { try { window.localStorage.setItem(MKEY, JSON.stringify(a)); missMem = null; } catch (e) { missMem = a; } }
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17l-5.6 3 1.1-6.3-4.6-4.4 6.3-.9z" fill="#DCA83C" stroke="#8A5B0E" stroke-width="1.2" stroke-linejoin="round"/></svg>';
  function star() {
    var s = '<span class="qrstarw"><span class="qrstar">' + STAR, n;
    for (n = 0; n < 8; n++) { var a = n * Math.PI / 4 + 0.3; s += '<i style="--dx:' + (Math.cos(a) * 17).toFixed(1) + 'px;--dy:' + (Math.sin(a) * 17).toFixed(1) + 'px"></i>'; }
    return s + '</span>Got it this time<span class="qrsr"> (you missed this one before)</span></span>';
  }
  function pips(el) {
    el.style.setProperty('--qrn', N); el.innerHTML = '';
    for (var i = 0; i < N; i++) {
      var li = document.createElement('li');
      li.className = 'qrpip' + (i < res.length ? (res[i] ? ' ok' : ' no') : (i === k && el === pipsEl ? ' now' : ''));
      el.appendChild(li);
    }
  }
  // Card QR: the largest layout every option fits -- 2x2 centred at 24 px when each option is one line; else 2x2 at 19 px
  // while each takes at most three lines in half the card; else one per row. Measured again when the card's width changes.
  function lines(b) {
    var r = b.querySelector('.qri').getClientRects(), tops = [], i, t;
    for (i = 0; i < r.length; i++) { t = Math.round(r[i].top); if (tops.every(function (x) { return Math.abs(x - t) > 4; })) tops.push(t); }
    return tops.length;
  }
  function fits(most) {
    var bs = optsEl.querySelectorAll('.qro'), i, b;
    for (i = 0; i < bs.length; i++) {
      b = bs[i];
      if (b.scrollWidth > b.clientWidth + 1 || b.firstChild.scrollWidth > b.firstChild.clientWidth + 1 || lines(b) > most) return false;
    }
    return true;
  }
  function fit() {
    if (!optsEl.firstChild || optsEl.querySelector('.qrpc')) return;       // Card RX: panels keep their own grid
    optsEl.className = 'qropts qrshort'; if (fits(1)) return;
    optsEl.className = 'qropts'; if (fits(3)) return;
    optsEl.className = 'qropts qr1';
  }
  var lastW = -1;                                                     // refit when the card's width changes (a turned
  function refit() { var w = optsEl.clientWidth; if (w !== lastW) { lastW = w; fit(); } }   // phone, the lock opening)
  if (window.ResizeObserver) new ResizeObserver(refit).observe(box); else window.addEventListener('resize', refit);
  function deal() {
    set = [];
    while (set.length < N) { if (!deck.length) deck = shuffle(all.map(function (_, i) { return i; })); var i = deck.pop(); if (set.indexOf(i) < 0) set.push(i); }
    k = 0; score = 0; res = []; wrongs = []; rv = 0; endEl.hidden = true; playEl.hidden = false; show();
  }
  function show() {
    var it = all[set[k]], order = it.s ? it.s.slice() : shuffle(it.o.map(function (_, i) { return i; }));   // 14.49
    q('.qrnum').textContent = 'Question ' + (k + 1) + ' of ' + N;
    q('.qrscore').textContent = score + ' right';
    pips(pipsEl);
    stemEl.innerHTML = it.q; optsEl.innerHTML = ''; fbEl.hidden = true; nextEl.hidden = true;
    figEl.innerHTML = ''; figEl.hidden = !it.i;                         // Card RQ: the question's picture
    if (it.i) {
      var st = document.createElement('div'), im = document.createElement('img');
      st.className = 'stack zoomable'; st.setAttribute('tabindex', '0'); st.setAttribute('role', 'button');
      st.setAttribute('aria-label', 'Enlarge picture');
      im.src = it.i; im.alt = 'The picture for this question'; im.decoding = 'async';
      if (it.wh) { im.width = it.wh[0]; im.height = it.wh[1]; }
      st.appendChild(im); figEl.appendChild(st);
    }
    if (it.p) {                                                         // Card RX: the panels are the options
      optsEl.className = 'qropts qrpan' + (it.pc === 1 ? ' qr1' : '');
      order.forEach(function (oi, pn) {                                   // Card SI: no letters; pictures are numbered as shown
        var w = document.createElement('div'), b = document.createElement('button'), im = document.createElement('img'), z = document.createElement('button');
        w.className = 'qrpc';
        b.type = 'button'; b.className = 'qro qrpo'; b.setAttribute('data-i', oi);
        im.src = it.p[oi]; im.alt = 'Picture ' + (pn + 1); im.decoding = 'async';
        if (it.pw) { im.width = it.pw[0]; im.height = it.pw[1]; }
        b.appendChild(im);
        b.addEventListener('click', function () { pick(oi); });
        z.type = 'button'; z.className = 'qrzoom'; z.setAttribute('aria-label', 'Enlarge picture ' + (pn + 1));
        z.innerHTML = '<span>' + LENS + '</span>';
        z.addEventListener('click', function (e) { e.stopPropagation(); zoom(it.p[oi], it.pw, 'Picture ' + (pn + 1), z); });
        w.appendChild(b); w.appendChild(z); optsEl.appendChild(w);
      });
      return;
    }
    order.forEach(function (oi) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'qro'; b.setAttribute('data-i', oi);
      b.innerHTML = '<span class="qrot"><span class="qri">' + it.o[oi] + '</span></span>';
      b.addEventListener('click', function () { pick(oi); });
      optsEl.appendChild(b);
    });
    lastW = optsEl.clientWidth; fit();
  }
  // Card RX: one panel, enlarged, in the site's lightbox look (29.38: .lbx, .stack, .lbxx); Escape or a tap closes it
  function zoom(src, wh, alt, from) {
    var ar = wh ? wh[0] / wh[1] : 1.1, bg = document.createElement('div'), st = document.createElement('div'), im = document.createElement('img');
    bg.className = 'lbx'; bg.setAttribute('role', 'dialog'); bg.setAttribute('aria-modal', 'true'); bg.setAttribute('aria-label', alt + ', enlarged');
    st.className = 'stack'; st.style.width = 'min(96vw, calc(86vh * ' + ar + '))';
    im.src = src; im.alt = alt; im.style.width = '100%'; im.style.height = 'auto'; im.style.display = 'block';
    st.appendChild(im);
    var x = document.createElement('button'); x.type = 'button'; x.className = 'lbxx'; x.textContent = 'Close';
    bg.appendChild(st); bg.appendChild(x);
    function close() { document.removeEventListener('keydown', key, true); bg.remove(); try { from.focus({ preventScroll: true }); } catch (e) { from.focus(); } }
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); close(); } else if (e.key === 'Tab') { e.preventDefault(); x.focus(); } }
    bg.addEventListener('click', close);
    document.addEventListener('keydown', key, true);
    document.body.appendChild(bg); x.focus();
  }
  function pick(oi) {
    var it = all[set[k]], nc = it.c || 1, ok = oi < nc;
    if (ok) score++;
    res.push(ok);
    var ms = missed(), mi = it.k ? ms.indexOf(it.k) : -1, fixed = ok && mi >= 0;   // Card VQ
    if (!ok) { wrongs.push({ i: set[k], oi: oi }); if (it.k && mi < 0) { ms.push(it.k); missSave(ms); } }
    else if (fixed) { ms.splice(mi, 1); missSave(ms); }
    Array.prototype.forEach.call(optsEl.querySelectorAll('.qro'), function (b) {
      var i = parseInt(b.getAttribute('data-i'), 10), st = i < nc ? 'right' : (i === oi ? 'wrong' : 'dim');
      b.disabled = true; b.setAttribute('aria-pressed', i === oi ? 'true' : 'false');
      b.className = 'qro ' + (it.p ? 'qrpo ' : '') + st;                   // every correct option shows
      if (st !== 'dim') b.insertAdjacentHTML('beforeend', '<span class="qrmk">' + (st === 'right' ? TICK : CROSS) + '</span>'
        + '<span class="qrsr">' + (st === 'right' ? ', correct' : ', not correct') + '</span>');
    });
    fbEl.className = 'qrfb ' + (ok ? 'ok' : 'no');
    var ans = it.p ? (nc > 1 ? 'The pictures with a tick are right.' : 'The picture with the tick is the answer.')   // Card SI: no letters
            : nc > 1 ? 'Either <strong>' + it.o.slice(0, nc).join('</strong> or <strong>') + '</strong> is right.'
                     : 'The answer is <strong>' + it.o[0] + '</strong>.';
    fbEl.innerHTML = '<span class="qrfbi">' + (ok ? TICK : CROSS) + '</span>'
      + (ok ? '<span class="qrfbh">Yes, well done!' + (fixed ? star() : '') + '</span>' + (it.r[oi] ? '<span class="qrfbr">' + it.r[oi] + '</span>' : '')
            : '<span class="qrfbh">Why this is wrong</span><span class="qrfbr">' + it.r[oi] + '</span><span class="qrans">' + ans + '</span>');
    fbEl.hidden = false;
    q('.qrscore').textContent = score + ' right';
    pips(pipsEl);
    nextEl.textContent = k + 1 < N ? 'Next question' : 'See your score';
    nextEl.hidden = false; nextEl.focus({ preventScroll: true });
    var r = nextEl.getBoundingClientRect();
    if (r.bottom > (window.innerHeight || 0)) nextEl.scrollIntoView({ block: 'nearest', behavior: calm ? 'auto' : 'smooth' });
  }
  function top() { var r = playEl.getBoundingClientRect(); if (r.top < 0) box.scrollIntoView({ block: 'start', behavior: calm ? 'auto' : 'smooth' }); }
  nextEl.addEventListener('click', function () {
    var kb = document.activeElement === nextEl;
    if (++k < N) {
      show(); top();
      if (kb) { var f = optsEl.querySelector('.qro'); if (f) f.focus({ preventScroll: true }); }
      return;
    }
    var b = best(); if (isNaN(b) || score > b) { best(score); b = score; }
    playEl.hidden = true; endEl.hidden = false;
    pips(sumEl);
    q('.qrbig').textContent = 'You got ' + score + ' out of ' + N;
    q('.qrbest').textContent = isNaN(best()) ? '' : 'Your best on this topic: ' + b + ' out of ' + N;
    rv = 0; review(false);                                              // Card VQ
    if (kb) { var fb_ = rvEl.querySelector('.qrrvx:not([disabled])'); (fb_ || q('.qragain')).focus({ preventScroll: true }); }
  });

  // Card VQ (29.62): the review step on the end card -- each wrong answer of the round, one at a time
  var rvEl = document.createElement('div'); rvEl.className = 'qrrv'; endEl.insertBefore(rvEl, q('.qragain'));
  function chosen(it, oi) {
    if (it.p) return '<span class="qrrvimgs"><img src="' + it.p[oi] + '" alt="The picture you picked"></span>';
    return it.o[oi];
  }
  function rights(it) {
    var nc = it.c || 1, i, s = '';
    if (it.p) { s = '<span class="qrrvimgs">'; for (i = 0; i < nc; i++) s += '<img src="' + it.p[i] + '" alt="The right picture">'; return s + '</span>'; }
    return it.o.slice(0, nc).join(' <span class="qrrvk">or</span> ');
  }
  function review(kb) {
    rvEl.innerHTML = '';
    if (!wrongs.length) { rvEl.innerHTML = '<p class="qrrvnone">Nothing to review: every answer was right.</p>'; return; }
    var w = wrongs[rv], it = all[w.i], M = wrongs.length;
    var h = '<div class="qrrvh"><span class="qrrvt">Look again at the ones you missed</span><span class="qrrvn">' + (rv + 1) + ' of ' + M + '</span></div>'
      + '<div class="qrrvc" tabindex="-1" role="group" aria-label="Missed question ' + (rv + 1) + ' of ' + M + '"><div class="qrstem">' + it.q + '</div>';
    if (it.i) h += '<div class="qrfig"><div class="stack zoomable" tabindex="0" role="button" aria-label="Enlarge picture"><img src="' + it.i + '" alt="The picture for this question"'
      + (it.wh ? ' width="' + it.wh[0] + '" height="' + it.wh[1] + '"' : '') + '></div></div>';
    h += '<div class="qrrvrow no"><span class="qrrvk">You picked</span><span class="qrrvv">' + chosen(it, w.oi) + '</span></div>'
      + '<div class="qrrvrow ok"><span class="qrrvk">' + ((it.c || 1) > 1 ? 'Right answers' : 'Right answer') + '</span><span class="qrrvv">' + rights(it) + '</span></div>'
      + (it.r[w.oi] ? '<div class="qrrvrow why"><span class="qrrvk">Why yours is wrong</span><span class="qrrvv">' + it.r[w.oi] + '</span></div>' : '')
      + '</div><div class="qrrvnav"><button type="button" class="rev qrrvb qrrvp"' + (rv ? '' : ' disabled') + '>Previous</button>'
      + '<button type="button" class="rev qrrvb qrrvx"' + (rv + 1 < M ? '' : ' disabled') + '>Next</button></div>';
    rvEl.innerHTML = h;
    rvEl.querySelector('.qrrvp').addEventListener('click', function () { if (rv) { rv--; review(true); } });
    rvEl.querySelector('.qrrvx').addEventListener('click', function () { if (rv + 1 < M) { rv++; review(true); } });
    if (kb) { var b = rvEl.querySelector(rv + 1 < M ? '.qrrvx' : '.qrrvp'); if (b && !b.disabled) b.focus({ preventScroll: true }); else q('.qragain').focus({ preventScroll: true }); }
  }
  rvEl.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowRight' && rv + 1 < wrongs.length) { e.preventDefault(); rv++; review(true); }
    else if (e.key === 'ArrowLeft' && rv > 0) { e.preventDefault(); rv--; review(true); }
  });
  q('.qragain').addEventListener('click', function () {
    var kb = document.activeElement === q('.qragain');
    deal(); top();
    if (kb) { var f = optsEl.querySelector('.qro'); if (f) f.focus({ preventScroll: true }); }
  });
  deal();
})();
