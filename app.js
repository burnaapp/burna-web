// Burna website: the week countdown, a live sample board, the pinned story, the effort calculator, the rank stage,
// the level meter and sections rising into place. Everything still reads right with no script or with reduced motion.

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
  var HERO = [['ROOKIE', '#6EBEFF'], ['MOVER', '#2F80FF'], ['CHARGER', '#2EA854'], ['GRINDER', '#8847FF'], ['ATHLETE', '#D32CE6'], ['BEAST', '#EB4B4B'], ['BURNA', '#FFDD00']];
  var heroEl = document.querySelector('.hero'), wb = $('wallbadge');
  if (heroEl && wb) {
    var hb = wb.querySelectorAll('img'), hi = 4, ht = null;
    var heroPick = function (i) {
      hi = i;
      heroEl.style.setProperty('--c', HERO[i][1]);
      $('wallword').textContent = HERO[i][0]; $('wallname').textContent = HERO[i][0];
      hb.forEach(function (b, k) { b.classList.toggle('on', k === i); });
    };
    heroPick(4);
    var run = function () { clearInterval(ht); ht = setInterval(function () { heroPick((hi + 1) % HERO.length); }, 2400); };
    if (!reduce) { run(); document.addEventListener('visibilitychange', function () { if (document.hidden) clearInterval(ht); else run(); }); }
  }

  // ---- The pinned story: scroll picks the step, and the phone shows its screen.
  var how = $('how');
  if (how) {
    var steps = how.querySelectorAll('.step'), shots = how.querySelectorAll('.phone img'), rail = how.querySelectorAll('.rail li');
    var glows = ['rgba(250,252,77,.16)', 'rgba(166,255,0,.16)', 'rgba(211,44,230,.22)', 'rgba(47,128,255,.18)'];
    var cur = -1, queued = false;
    var show = function (i) {
      if (i === cur) return; cur = i;
      for (var k = 0; k < steps.length; k++) {
        steps[k].classList.toggle('on', k === i); shots[k].classList.toggle('on', k === i);
        rail[k].classList.toggle('on', k === i); rail[k].classList.toggle('done', k < i);
      }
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
      P.forEach(function (p) { p.querySelector('.cal u').style.transition = 'none'; p.querySelector('.cal u').style.width = '0'; p.querySelector('.cal b').textContent = '0'; p.querySelector('.by').classList.remove('on'); p.querySelector('.eff').classList.remove('on'); p.querySelector('.eff b').textContent = '0.0'; });
      $('dverdict').classList.remove('on');
    };
    var play = function () {
      var S = SESS[si]; reset();
      $('dsess').textContent = S[0]; dots.forEach(function (d, k) { d.classList.toggle('on', k === si); });
      later(function () {
        P.forEach(function (p, k) { var u = p.querySelector('.cal u'); u.style.transition = ''; u.style.width = S[1][k] / MAXK * 100 + '%'; tween(p.querySelector('.cal b'), S[1][k], 1500, 0); });
      }, 450);
      later(function () { P.forEach(function (p) { p.querySelector('.by').classList.add('on'); }); }, 2300);
      later(function () { P.forEach(function (p, k) { p.querySelector('.eff').classList.add('on'); tween(p.querySelector('.eff b'), S[2][k], 1000, 1); }); }, 3000);
      later(function () { $('dverdict').classList.add('on'); }, 4300);
      later(function () { si = (si + 1) % SESS.length; play(); }, 7600);
    };
    var showEnd = function () {
      var S = SESS[0]; $('dsess').textContent = S[0];
      P.forEach(function (p, k) { p.querySelector('.cal u').style.width = S[1][k] / MAXK * 100 + '%'; p.querySelector('.cal b').textContent = S[1][k]; p.querySelector('.by').classList.add('on'); p.querySelector('.eff').classList.add('on'); p.querySelector('.eff b').textContent = S[2][k].toFixed(1); });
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
      ['ROOKIE', '#6EBEFF', 'Everyone starts here.', 5], ['MOVER', '#2F80FF', 'You showed up. Keep showing up.', 5],
      ['CHARGER', '#2EA854', 'Steady weeks start to stack.', 5], ['GRINDER', '#8847FF', 'Few players push this hard.', 5],
      ['ATHLETE', '#D32CE6', 'Near the top of the pack.', 5], ['BEAST', '#EB4B4B', 'Rare air.', 5], ['BURNA', '#FFDD00', 'The top of the league.', 0]
    ];
    var section = $('ranks'), badges = $('rbadge').querySelectorAll('img'), btns = ladder.querySelectorAll('button'), stars = $('rstars').querySelectorAll('i');
    var idx = 4, auto = null, starTimer = null;
    var pick = function (i) {
      idx = i; var R = RANKS[i];
      section.style.setProperty('--c', R[1]);
      $('rname').textContent = R[0]; $('rline').textContent = R[2];
      badges.forEach(function (b, k) { b.classList.toggle('on', k === i); });
      btns.forEach(function (b, k) { b.setAttribute('aria-pressed', String(k === i)); b.classList.toggle('past', k < i); });
      $('rstars').style.visibility = R[3] ? 'visible' : 'hidden';
      var n = 0; clearInterval(starTimer);
      stars.forEach(function (s) { s.classList.remove('on'); });
      var fill = function () { if (n < stars.length) stars[n++].classList.add('on'); else clearInterval(starTimer); };
      if (reduce) { stars.forEach(function (s) { s.classList.add('on'); }); } else { starTimer = setInterval(fill, 260); }
    };
    btns.forEach(function (b, i) { b.addEventListener('click', function () { clearInterval(auto); pick(i); }); });
    pick(4);
    if (!reduce) visible(section, function () {
      pick(0);
      auto = setInterval(function () { if (idx >= RANKS.length - 1) { clearInterval(auto); return; } pick(idx + 1); }, 1700);
    }, '0px 0px -30% 0px');
  }

  // ---- The level meter fills, and the level ticks up, when it comes into view.
  var level = $('level');
  if (level) visible(level, function () {
    var lvl = $('lvl'), meter = $('lmeter');
    if (reduce) { meter.style.width = '64%'; return; }
    requestAnimationFrame(function () { meter.style.width = '100%'; });
    setTimeout(function () { lvl.textContent = '13'; meter.style.transition = 'none'; meter.style.width = '0'; requestAnimationFrame(function () { requestAnimationFrame(function () { meter.style.transition = ''; meter.style.width = '64%'; }); }); }, 1700);
  });
  if (level && reduce) { $('lmeter').style.width = '64%'; }

  // ---- The rank-up moment, looping while it is on screen.
  var ru = $('ru');
  if (ru) {
    var stars = ru.querySelectorAll('.ru-stars i'), ruName = ru.querySelector('.ru-name'), ruTimer = null, seen = false;
    var cycle = function () {
      ru.classList.remove('go'); ruName.textContent = 'CHARGER';
      stars.forEach(function (x, k) { x.classList.add('on'); });
      void ru.offsetWidth;
      setTimeout(function () { ru.classList.add('go'); setTimeout(function () { ruName.textContent = 'GRINDER'; stars.forEach(function (x) { x.classList.remove('on'); }); }, 600); }, 1200);
    };
    if (reduce) { ru.classList.add('go'); ruName.textContent = 'GRINDER'; }
    else if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { if (!ruTimer) { cycle(); ruTimer = setInterval(cycle, 5200); } }
        else { clearInterval(ruTimer); ruTimer = null; }
      }, { threshold: .4 }).observe(ru);
    }
  }

  // ---- A sample week among friends: effort builds up, and the lead changes hands. Names and numbers are made up.
  var lanes2 = $('lanes2');
  if (lanes2) {
    var DAYS = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];
    var folks = [
      { n: 'LEO', a: '02', c: '#D32CE6', end: 61, curve: [4, 12, 20, 34, 42, 55, 61] }, { n: 'MAYA', a: '03', c: '#EB4B4B', end: 57, curve: [10, 18, 27, 33, 44, 50, 57] },
      { n: 'NOAH', a: '10', c: '#8847FF', end: 66, curve: [2, 6, 15, 30, 44, 58, 66] }, { n: 'YOU', a: '11', c: '#FAFC4D', end: 52, curve: [8, 14, 22, 29, 37, 45, 52] }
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
      var best = -1, hi2 = 0;
      folks.forEach(function (f, k) { var v = at(f, t); f.v = v; if (v > hi2) { hi2 = v; best = k; } });
      folks.forEach(function (f, k) {
        var p = f.v / MAX, trk = f.row.querySelector('.trk'), room = trk.clientWidth - 38;
        f.row.querySelector('.av').style.transform = 'translateX(' + p * room + 'px)';
        f.row.querySelector('.fill').style.width = p * room + 38 + 'px';
        f.row.querySelector('.ef').textContent = f.v.toFixed(0);
        f.row.classList.toggle('first', k === best);
      });
      $('racetime').textContent = DAYS[Math.min(6, Math.floor(t))];
    };
    draw(reduce ? 6 : 0);
    if (!reduce && 'IntersectionObserver' in window) {
      var raf = null, t0 = 0, SPAN = 11000, HOLD = 2200;
      var frame = function (now) {
        if (!t0) t0 = now;
        var e = now - t0, t = Math.min(6, e / SPAN * 6);
        draw(t);
        if (e > SPAN + HOLD) t0 = now;
        raf = requestAnimationFrame(frame);
      };
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) { if (!raf) { t0 = 0; raf = requestAnimationFrame(frame); } }
        else if (raf) { cancelAnimationFrame(raf); raf = null; }
      }, { threshold: .3 }).observe($('race'));
    }
  }
})();
