// Burna website: the week countdown, the pinned story, the effort demo, the rank stage, the titles, the friends race,
// the welcome crown and sections rising into place. Everything still reads right with no script or with reduced motion.

(function () {
  window.burnaReady = true;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };

  // ---- Time left in this week. Weeks run Sunday 3 AM to the next Sunday 3 AM, Pacific time, as in the app (1D 17H, 5H 12M, 40M).
  var live = $('live');
  if (live && window.Intl) {
    var fmt;
    try {
      fmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' });
    } catch (e) { fmt = null; }
    var offset = function (t) {
      var p = {};
      fmt.formatToParts(new Date(t)).forEach(function (x) { p[x.type] = +x.value; });
      return Date.UTC(p.year, p.month - 1, p.day, p.hour % 24, p.minute, p.second) - Math.floor(t / 1000) * 1000;
    };
    var left = function () {
      var now = Date.now(), wall = now + offset(now), d = new Date(wall);
      var day = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
      var end = day + ((7 - d.getUTCDay()) % 7) * 864e5 + 3 * 36e5;
      if (end <= wall) end += 7 * 864e5;
      var endUTC = end - offset(end - offset(now));
      var s = Math.max(0, Math.floor((endUTC - now) / 1000));
      var dd = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
      return dd > 0 ? dd + 'D ' + h + 'H' : (h > 0 ? h + 'H ' + m + 'M' : m + 'M');
    };
    if (fmt && fmt.formatToParts) {
      var value = document.createElement('b');
      var tick = function () { value.textContent = left(); };
      tick();
      live.textContent = 'This week ends in ';
      live.appendChild(value);
      setInterval(tick, 30000);
    }
  }

  var visible = function (el, cb, margin) {
    if (!('IntersectionObserver' in window)) { cb(); return; }
    var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { o.disconnect(); cb(); } }, { rootMargin: margin || '0px 0px -10% 0px' });
    o.observe(el);
  };

  // ---- Sections rise into place once.
  var rises = document.querySelectorAll('.rise');
  for (var r = 0; r < rises.length; r++) (function (el) { visible(el, function () { el.classList.add('in'); }); })(rises[r]);

  // ---- The hero: a rank wall. The badge climbs through the ranks and the page takes each rank's colour.
  var HERO = [['ROOKIE', '#6EBEFF'], ['MOVER', '#2F80FF'], ['CHARGER', '#2EA854'], ['GRINDER', '#8847FF'], ['ATHLETE', '#D32CE6'], ['BEAST', '#EB4B4B'], ['BURNA', '#FAFC4D']];
  var heroEl = document.querySelector('.hero'), wb = $('wallbadge');
  if (heroEl && wb) {
    var hb = wb.querySelectorAll('img'), hi = 4, ht = null;
    var heroPick = function (i) {
      hi = i;
      heroEl.style.setProperty('--c', HERO[i][1]);
      $('wallname').textContent = HERO[i][0];
      hb.forEach(function (b, k) { b.classList.toggle('on', k === i); });
    };
    heroPick(4);
    var run = function () { clearInterval(ht); ht = setInterval(function () { heroPick((hi + 1) % HERO.length); }, 1400); };
    if (!reduce) { run(); document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(ht); else run(); }); }
  }

  // ---- The pinned story: scroll picks the step, and the phone shows its screen.
  var how = $('how');
  if (how) {
    var steps = how.querySelectorAll('.step'), shots = how.querySelectorAll('.phone img'), rail = how.querySelectorAll('.rail li');
    var glows = ['rgba(250,252,77,.16)', 'rgba(166,255,0,.16)', 'rgba(211,44,230,.22)', 'rgba(47,128,255,.18)'];
    // The first two steps both show the leaderboard.
    var shotFor = [0, 0, 1, 2], cur = -1, queued = false;
    var show = function (i) {
      if (i === cur) return; cur = i;
      for (var k = 0; k < steps.length; k++) {
        steps[k].classList.toggle('on', k === i);
        rail[k].classList.toggle('on', k === i); rail[k].classList.toggle('done', k < i);
      }
      shots.forEach(function (s, k) { s.classList.toggle('on', k === shotFor[i]); });
      how.querySelector('.device').style.setProperty('--glow', glows[i]);
    };
    var update = function () {
      queued = false;
      var b = how.getBoundingClientRect(), span = b.height - innerHeight;
      var p = span > 0 ? Math.min(.999, Math.max(0, -b.top / span)) : 0;
      show(Math.floor(p * steps.length));
    };
    addEventListener('scroll', function () { if (!queued) { queued = true; requestAnimationFrame(update); } }, { passive: true });
    addEventListener('resize', update);
    update();
  }

  // ---- The effort demo plays by itself: the same session for a lighter and a heavier player, calories differ, effort comes out close.
  var demo = $('demo');
  if (demo) {
    var SESS = [
      ['30 MIN RUN', [407, 690], [7.4, 7.3]], ['60 MIN RIDE', [500, 850], [9.1, 8.9]], ['45 MIN STRENGTH', [253, 437], [4.6, 4.6]]
    ], KG = [55, 95], MAXK = 900, si = 0, timers = [];
    var P = [$('p1'), $('p2')], dots = demo.querySelectorAll('.dots i');
    var tween = function (el, to, ms, dec) {
      var t0 = performance.now();
      (function f(now) { var p = Math.min(1, (now - t0) / ms), e = 1 - Math.pow(1 - p, 3); el.textContent = (to * e).toFixed(dec); if (p < 1) requestAnimationFrame(f); })(t0);
    };
    var later = function (fn, ms) { timers.push(setTimeout(fn, ms)); };
    var reset = function () {
      P.forEach(function (p) { p.querySelector('.cal u').style.transition = 'none'; p.querySelector('.cal u').style.width = '0'; p.querySelector('.cal b').textContent = '0'; p.querySelector('.eff').classList.remove('on'); p.querySelector('.eff b').textContent = '0.0'; });
      $('dverdict').classList.remove('on');
    };
    var play = function () {
      var S = SESS[si]; reset();
      $('dsess').textContent = S[0]; dots.forEach(function (d, k) { d.classList.toggle('on', k === si); });
      later(function () {
        P.forEach(function (p, k) { var u = p.querySelector('.cal u'); u.style.transition = ''; u.style.width = S[1][k] / MAXK * 100 + '%'; tween(p.querySelector('.cal b'), S[1][k], 600, 0); });
      }, 120);
      later(function () { P.forEach(function (p, k) { p.querySelector('.eff').classList.add('on'); tween(p.querySelector('.eff b'), S[2][k], 450, 1); }); }, 750);
      later(function () { $('dverdict').classList.add('on'); }, 1200);
      later(function () { si = (si + 1) % SESS.length; play(); }, 3200);
    };
    var showEnd = function () {
      var S = SESS[0]; $('dsess').textContent = S[0];
      P.forEach(function (p, k) { p.querySelector('.cal u').style.width = S[1][k] / MAXK * 100 + '%'; p.querySelector('.cal b').textContent = S[1][k]; p.querySelector('.eff').classList.add('on'); p.querySelector('.eff b').textContent = S[2][k].toFixed(1); });
      $('dverdict').classList.add('on');
    };
    if (reduce || !('IntersectionObserver' in window)) showEnd();
    else new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) { si = 0; play(); } else { timers.forEach(clearTimeout); timers = []; }
    }, { threshold: .35 }).observe(demo);
  }

  // ---- The rank stage: pick a rank, or let it climb on its own until you do.
  var ladder = $('ladder');
  if (ladder) {
    var RANKS = [
      ['ROOKIE', '#6EBEFF', 5], ['MOVER', '#2F80FF', 5],
      ['CHARGER', '#2EA854', 5], ['GRINDER', '#8847FF', 5],
      ['ATHLETE', '#D32CE6', 5], ['BEAST', '#EB4B4B', 5], ['BURNA', '#FAFC4D', 0]
    ];
    var section = $('ranks'), badges = $('rbadge').querySelectorAll('img'), btns = ladder.querySelectorAll('button'), stars = $('rstars').querySelectorAll('i');
    var idx = 4, auto = null, starTimer = null;
    var pick = function (i) {
      idx = i; var R = RANKS[i];
      section.style.setProperty('--c', R[1]);
      $('rname').textContent = R[0];
      badges.forEach(function (b, k) { b.classList.toggle('on', k === i); });
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); b.classList.toggle('past', k < i); });
      $('rstars').style.visibility = R[2] ? 'visible' : 'hidden';
      var n = 0; clearInterval(starTimer);
      stars.forEach(function (s) { s.classList.remove('on'); });
      var fill = function () { if (n < stars.length) stars[n++].classList.add('on'); else clearInterval(starTimer); };
      if (reduce) { stars.forEach(function (s) { s.classList.add('on'); }); } else { starTimer = setInterval(fill, 70); }
    };
    btns.forEach(function (b, i) { b.addEventListener('click', function () { clearInterval(auto); pick(i); }); });
    pick(4);
    if (!reduce) visible(section, function () {
      pick(0);
      auto = setInterval(function () { if (idx >= RANKS.length - 1) { clearInterval(auto); return; } pick(idx + 1); }, 650);
    }, '0px 0px -30% 0px');
  }

  // ---- Titles: your row on the board puts on each title in turn, and says how it is earned. Pick one to try it on.
  var picks = $('picks');
  if (picks) {
    var wear = picks.querySelectorAll('button'), worn = $('worn'), how2 = $('earned'), ti = 0, titleTimer = null, picked = false;
    var put = function (i) {
      ti = i; var b = wear[i];
      $('titles').style.setProperty('--t', b.style.getPropertyValue('--c'));
      worn.textContent = b.textContent; how2.textContent = b.getAttribute('data-how');
      wear.forEach(function (x, k) { x.setAttribute('aria-pressed', String(k === i)); });
      [worn, how2].forEach(function (el) { el.classList.remove('pop'); void el.offsetWidth; el.classList.add('pop'); });
    };
    wear.forEach(function (b, i) { b.addEventListener('click', function () { picked = true; clearInterval(titleTimer); put(i); }); });
    put(0);
    if (!reduce && 'IntersectionObserver' in window) new IntersectionObserver(function (es) {
      clearInterval(titleTimer);
      if (es[0].isIntersecting && !picked) titleTimer = setInterval(function () { put((ti + 1) % wear.length); }, 1100);
    }, { threshold: .35 }).observe($('titles'));
  }

  // ---- The rank-up moment, looping while it is on screen.
  var ru = $('ru');
  if (ru) {
    var stars = ru.querySelectorAll('.ru-stars i'), ruName = ru.querySelector('.ru-name'), ruTimer = null, seen = false;
    var cycle = function () {
      ru.classList.remove('go'); ruName.textContent = 'CHARGER';
      stars.forEach(function (x, k) { x.classList.add('on'); });
      void ru.offsetWidth;
      setTimeout(function () { ru.classList.add('go'); setTimeout(function () { ruName.textContent = 'GRINDER'; stars.forEach(function (x) { x.classList.remove('on'); }); }, 300); }, 450);
    };
    if (reduce) { ru.classList.add('go'); ruName.textContent = 'GRINDER'; }
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { if (!ruTimer) { cycle(); ruTimer = setInterval(cycle, 2600); } }
        else { clearInterval(ruTimer); ruTimer = null; }
      }, { threshold: .4 }).observe(ru);
    }
  }

  // ---- A sample week among friends: effort builds up, and the lead changes hands. Names and numbers are made up.
  var lanes2 = $('lanes2');
  if (lanes2) {
    var DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    var folks = [
      { n: 'LEO', a: '02', c: '#D32CE6', curve: [12, 20, 27, 36, 43, 51, 57] }, { n: 'MAYA', a: '03', c: '#EB4B4B', curve: [10, 22, 30, 34, 42, 47, 52] },
      { n: 'NOAH', a: '10', c: '#8847FF', curve: [6, 14, 30, 38, 47, 55, 61] }, { n: 'YOU', a: '11', c: '#FAFC4D', curve: [4, 11, 19, 31, 45, 53, 66] }
    ];
    var MAX = 70;
    folks.forEach(function (f) {
      var row = document.createElement('div'); row.className = 'lane2';
      row.innerHTML = '<span class="nm">' + f.n + '</span><div class="trk"><div class="fill"></div><div class="av" style="--c:' + f.c + '"><img src="avatars/' + f.a + '.jpg" alt=""></div></div><span class="ef">0</span>';
      row.style.setProperty('--c', f.c); lanes2.appendChild(row); f.row = row;
    });
    var at = function (f, t) { // t in 0..6 days, linear between the daily totals
      var i = Math.min(5, Math.floor(t)), a0 = i === 0 && t < 0 ? 0 : f.curve[i], a1 = f.curve[i + 1];
      return a0 + (a1 - a0) * (t - i);
    };
    var draw = function (t) {
      folks.forEach(function (f) { f.v = at(f, t); });
      var order = folks.slice().sort(function (x, y) { return y.v - x.v; });
      var step = folks[1].row.offsetTop - folks[0].row.offsetTop;
      folks.forEach(function (f, k) {
        var p = f.v / MAX, room = f.row.querySelector('.trk').clientWidth - 42, place = order.indexOf(f);
        f.row.querySelector('.av').style.transform = 'translateX(' + p * room + 'px)';
        f.row.querySelector('.fill').style.width = p * room + 21 + 'px';
        f.row.querySelector('.ef').textContent = f.v.toFixed(0);
        f.row.style.transform = 'translateY(' + (place - k) * step + 'px)';
        f.row.classList.toggle('first', place === 0);
      });
      $('racetime').textContent = DAYS[Math.min(6, Math.floor(t + .001))];
      lanes2.classList.toggle('won', t >= 6);
    };
    draw(reduce ? 6 : 0);
    if (!reduce && 'IntersectionObserver' in window) {
      var raf = null, t0 = 0, SPAN = 2400, HOLD = 1500;
      var frame = function (now) {
        if (!t0) t0 = now;
        var e = now - t0, x = Math.min(6, e / SPAN * 6), day = Math.floor(x), part = x - day;
        // Each day lands with a beat: quick off the mark, settling before the next.
        draw(Math.min(6, day + 1 - Math.pow(1 - part, 3)));
        if (e > SPAN + HOLD) t0 = now;
        raf = requestAnimationFrame(frame);
      };
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { if (!raf) { t0 = 0; raf = requestAnimationFrame(frame); } }
        else if (raf) { cancelAnimationFrame(raf); raf = null; }
      }, { threshold: .3 }).observe($('race'));
    }
  }

  // ---- The final call: the app's welcome. Three diamonds are thrown into a crown, the sides fold behind the middle one and
  // two ribbons drop. It plays once when it comes into view.
  var crown = $('crown');
  if (crown && crown.getContext && window.Path2D) {
    var g = crown.getContext('2d');
    var shape = function (pts) { var p = new Path2D(); pts.forEach(function (q, i) { p[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); p.closePath(); return p; };
    var DIA = shape([[89.25, .75], [165, 207.5], [89.5, 302.25], [13.25, 207.5]]);
    var RIBBONS = [
      shape([[14, 236.25], [14, 237.25], [89.25, 331], [164.75, 237.25], [164.75, 236.25], [155.25, 236.25], [154, 237], [90.75, 316.25], [89, 317.25], [24.75, 237], [23.5, 236.25]]),
      shape([[13.75, 265.25], [89, 359.75], [89.75, 359.75], [165, 265.5], [154, 265.5], [89.25, 346], [24.75, 265.5]])
    ];
    // The finished logo is 120 x 240 with its middle at (CX, CY). Diamonds turn about their bottom point (PY).
    var CX = 170, CY = 250, K = 240 / 360, PY = 302.25, BASE = CY + (PY - 180) * K;
    var FALL = [.64, .2, .42], FLIGHT = .24, FAR = 420, FOLD = 1.25, FOLDED = FOLD + .36, RIBBON = [2.05, 2.55], END = 3.3, LEAN = .66, SIDE = .74;
    var seg = function (t, a, b) { return Math.max(0, Math.min(1, (t - a) / (b - a))); };
    var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
    var spring = function (t) { return t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6.2 * t) * Math.cos(8.5 * t) * (1 - t); };
    var piece = function (p, x, y, k, a, rot, py, gap) {
      if (a <= 0 || k <= 0) return;
      g.save(); g.globalAlpha = Math.min(1, a); g.translate(x, y); g.rotate(rot); g.scale(k, k); g.translate(-89.5, -py);
      // A dark gap round a diamond keeps the crown's points separate.
      if (gap) { g.strokeStyle = '#0A0A0B'; g.lineWidth = gap; g.lineJoin = 'miter'; g.stroke(p); }
      g.fillStyle = '#FAFC4D'; g.fill(p); g.restore();
    };
    // Thrown like a javelin: it flies in point first along its own line, strikes the shared point and quivers.
    var javelin = function (t, i, lean) {
      var x = seg(t, FALL[i], FALL[i] + FLIGHT), hit = t - FALL[i] - FLIGHT;
      var quiver = hit > 0 && hit < .55 ? .13 * Math.exp(-8 * hit) * Math.sin(34 * hit) * (i === 2 ? -1 : 1) * (1 - seg(hit, .4, .55)) : 0;
      var away = (1 - Math.pow(x, 1.5)) * FAR;
      return { rot: lean + quiver, x: CX + Math.sin(lean) * away, y: BASE - Math.cos(lean) * away, a: x > 0 ? 1 : 0, flying: x > 0 && x < 1, hit: hit };
    };
    var thrown = function (j, size, gap) {
      if (j.flying) for (var n = 3; n > 0; n--) piece(DIA, j.x + Math.sin(j.rot) * n * 34, j.y - Math.cos(j.rot) * n * 34, K * size * (1 - n * .14), .3 - n * .07, j.rot, PY);
      piece(DIA, j.x, j.y, K * size, j.a, j.rot, PY, gap);
    };
    var paint = function (t) {
      g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, 600, 390); g.translate(130, 0);
      var js = [javelin(t, 0, 0), javelin(t, 1, -LEAN), javelin(t, 2, LEAN)], jolt = 0, tuck = 0;
      js.forEach(function (j) { if (j.hit > 0 && j.hit < .3) jolt += 7 * Math.exp(-14 * j.hit) * Math.sin(40 * j.hit); });
      g.translate(0, jolt);
      var f = ease(seg(t, FOLD, FOLDED));
      if (f < 1) [1, 2].forEach(function (i) { var j = js[i]; thrown({ rot: j.rot * (1 - f), x: j.x, y: j.y, a: j.a, flying: j.flying }, SIDE); });
      else tuck = Math.min(1, 2 * Math.sin(seg(t, FOLDED, FOLDED + .28) * Math.PI));
      var k = 1 + .025 * tuck; g.save(); g.translate(CX, BASE); g.scale(k, k); g.translate(-CX, -BASE); thrown(js[0], 1, 22); g.restore();
      RIBBONS.forEach(function (p, i) { var u = spring(seg(t, RIBBON[i], RIBBON[i] + .55)); if (u > 0) piece(p, CX, CY - (1 - u) * 34, K, seg(t, RIBBON[i], RIBBON[i] + .16), 0, 180); });
    };
    if (reduce || !('IntersectionObserver' in window)) paint(END);
    else visible(crown, function () {
      var t0 = null;
      requestAnimationFrame(function frame(now) { if (t0 === null) t0 = now; var t = (now - t0) / 1000; paint(Math.min(t, END)); if (t < END) requestAnimationFrame(frame); });
    }, '0px 0px -25% 0px');
  }
})();
