// The XP tube: the same liquid-metal shader the app draws, in WebGL. Colours pour in one after another as a week's XP is counted.
(function () {
  var canvas = document.getElementById('xptube');
  if (!canvas) return;
  var stage = canvas.closest('.xp-stage');
  var SPILL = 40, HEIGHT = 66;
  var FRAG = `precision highp float;

uniform vec2 size;
uniform vec2 box;
uniform float dens;
uniform float t;
uniform float level;
uniform float amp;
uniform float flash;
uniform float edge[5];
uniform vec3 rank;

float xpHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }

float xpNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(xpHash(i), xpHash(i + vec2(1.0, 0.0)), f.x), mix(xpHash(i + vec2(0.0, 1.0)), xpHash(i + vec2(1.0, 1.0)), f.x), f.y);
}

float xpFbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 5; i++) {
        v += a * xpNoise(p);
        p = mat2(1.6, 1.2, -1.2, 1.6) * p;
        a *= 0.5;
    }
    return v;
}

vec3 xpColor(int i) {
    if (i == 0) return vec3(0.80, 0.84, 0.92);
    if (i == 1) return vec3(1.0, 0.70, 0.08);
    if (i == 2) return vec3(0.42, 1.0, 0.08);
    if (i == 3) return vec3(0.10, 0.80, 1.0);
    return rank;
}

vec3 xpTint(float a) {
    vec3 c = vec3(0.34, 0.30, 0.58);
    for (int i = 0; i < 5; i++) c = mix(c, xpColor(i), smoothstep(edge[i] - 0.025, edge[i] + 0.025, a));
    return c;
}

void main() {
    vec2 coord = gl_FragCoord.xy;
    vec2 p = coord / dens - size * 0.5;
    vec2 halfBox = box * 0.5;
    float r = min(halfBox.x, halfBox.y) * 0.92;
    vec2 corner = abs(p) - halfBox + r;
    float d = length(max(corner, 0.0)) + min(max(corner.x, corner.y), 0.0) - r;
    vec2 uv = p / box + 0.5;
    float along = uv.x;
    float across = uv.y;
    float len = box.x;
    vec2 w = p / 70.0;
    vec2 q = vec2(xpFbm(w + vec2(0.0, -t * 0.32)), xpFbm(w + vec2(5.2, t * 0.21)));
    float f = xpFbm(w * 1.4 + q * 2.6 + vec2(t * 0.08, -t * 0.42));
    float wave = (sin(across * 7.0 + t * 3.1) * 0.55 + sin(across * 13.0 - t * 4.6) * 0.3 + (q.x - 0.5) * 1.4) * amp * 0.55;
    float surface = level + wave;
    float dist = (along - surface) * len;
    float poured = step(0.002, level);
    float fill = (1.0 - smoothstep(-1.2, 1.2, dist)) * poured;
    vec3 c = xpTint(along + (f - 0.5) * 0.13);
    vec3 top = xpTint(max(surface - 0.03, 0.0));
    vec3 col = vec3(0.0);
    float a = 0.0;
    if (d < 1.0) {
        float depth = clamp(-dist / (len * 0.75), 0.0, 1.0);
        vec3 liquid = c * (0.28 + 0.55 * (1.0 - depth)) + c * pow(f, 2.0) * 0.55;
        float veins = pow(max(1.0 - abs(xpFbm(w * 2.1 + q * 3.4 - vec2(0.0, t * 0.55)) * 2.0 - 1.0), 0.0), 9.0);
        liquid += mix(c, vec3(1.0), 0.55) * veins * 0.75;
        for (int i = 0; i < 3; i++) {
            float fi = float(i);
            vec2 g = p / (26.0 + fi * 17.0) + vec2(sin(t * 0.7 + fi * 2.0) * 0.3, -t * (0.55 + fi * 0.23));
            vec2 id = floor(g);
            vec2 fr = fract(g) - 0.5;
            float rr = xpHash(id + fi * 7.3);
            vec2 o = vec2(xpHash(id + 2.1), xpHash(id + 8.7)) - 0.5;
            float dd = length(fr - o * 0.6);
            liquid += mix(c, vec3(1.0), 0.7) * step(0.72, rr) * ((1.0 - smoothstep(0.0, 0.07, dd)) * (0.6 + 0.4 * sin(t * 5.0 + rr * 40.0)));
        }
        liquid += mix(top, vec3(1.0), 0.6) * exp(-abs(dist) / 5.0) * 1.1 + top * exp(-max(-dist, 0.0) / 34.0) * 0.45;
        liquid *= 0.78 + 0.22 * smoothstep(0.0, 26.0, -d);
        float vapor = exp(-max(dist, 0.0) / 38.0) * smoothstep(0.35, 0.85, xpFbm(w * 1.8 + vec2(q.y * 2.0, -t * 0.9))) * poured;
        vec3 air = vec3(0.06, 0.065, 0.09) + top * vapor * 0.7;
        col = mix(air, liquid, fill);
        a = mix(0.62 + vapor * 0.3, 1.0, fill);
        col += vec3(1.0) * flash * (0.35 + f * 0.6);
        float shine = (1.0 - smoothstep(0.0, 0.09, abs((1.0 - uv.y) - 0.17))) * smoothstep(4.0, 22.0, -d);
        col += vec3(1.0) * shine * 0.16;
        col += mix(vec3(1.0), c, fill) * (1.0 - smoothstep(0.0, 7.0, -d)) * 0.35;
    }
    float inside = 1.0 - smoothstep(-0.8, 0.8, d);
    col *= inside;
    a *= inside;
    float rim = exp(-abs(d) * 1.25);
    float near = (1.0 - smoothstep(-46.0, 46.0, (along - level) * len)) * poured;
    vec3 glow = mix(vec3(0.35, 0.40, 0.62), xpTint(clamp(along, 0.0, max(level - 0.05, 0.0))), near);
    col += mix(glow, vec3(1.0), 0.45) * rim * 0.75;
    a = max(a, rim * 0.75);
    float halo = exp(-max(d, 0.0) / 22.0) * (1.0 - inside) * (near * 0.62 + 0.07 + flash * 1.2);
    halo *= 0.75 + 0.5 * xpFbm(p / 38.0 + vec2(0.0, -t * 0.7));
    halo *= 1.0 - smoothstep(10.0, 36.0, d);
    col += glow * halo;
    a = clamp(a + halo * 0.7, 0.0, 1.0);
    gl_FragColor = vec4(vec3(min(col, vec3(1.0)) * min(1.0, a + 0.35 * step(a, 0.999))), a);
}
`;
  var VERT = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0.0, 1.0); }';
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false });
  if (!gl) { stage.classList.add('flat'); return; }
  var compile = function (type, text) {
    var s = gl.createShader(type); gl.shaderSource(s, text); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.warn(gl.getShaderInfoLog(s)); return null; }
    return s;
  };
  var vs = compile(gl.VERTEX_SHADER, VERT), fs = compile(gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) { stage.classList.add('flat'); return; }
  var prog = gl.createProgram(); gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { stage.classList.add('flat'); return; }
  gl.useProgram(prog);
  var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {}; ['size', 'box', 'dens', 't', 'level', 'amp', 'flash', 'edge', 'rank'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });
  gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

  // The pour runs at twice its first pace.
  var SPEED = 2;
  var CALM = 0.007;
  var fluid = { edges: [2, 2, 2, 2, 2], amp: CALM, flash: 0, level: 0 };
  var rankColor = [0.533, 0.278, 1.0];
  var boxW = 300, dpr = 1;
  var fit = function () {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    boxW = canvas.parentNode.clientWidth;
    var w = boxW + SPILL * 2, h = HEIGHT + SPILL * 2;
    canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
  };
  fit(); addEventListener('resize', fit);

  var t0 = performance.now(), last = t0, running = false;
  var draw = function (now) {
    var dt = Math.min(0.05, (now - last) / 1000) * SPEED; last = now;
    fluid.amp += (CALM - fluid.amp) * Math.min(1, dt * 2.2);
    fluid.flash *= Math.exp(-dt * 3.4);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(U.size, boxW + SPILL * 2, HEIGHT + SPILL * 2);
    gl.uniform2f(U.box, boxW, HEIGHT);
    gl.uniform1f(U.dens, dpr);
    gl.uniform1f(U.t, (now - t0) / 1000);
    gl.uniform1f(U.level, fluid.level);
    gl.uniform1f(U.amp, fluid.amp);
    gl.uniform1f(U.flash, fluid.flash);
    gl.uniform1fv(U.edge, new Float32Array(fluid.edges));
    gl.uniform3f(U.rank, rankColor[0], rankColor[1], rankColor[2]);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  var frame = function (now) { if (!running) return; script(now); draw(now); requestAnimationFrame(frame); };

  // The week's XP, poured colour by colour: [label, xp, level the tube reaches].
  var STEPS = [['Finished the week', 10, 0.12], ['Podium', 30, 0.30], ['Workouts', 135, 0.60], ['Streak', 15, 0.76], ['Rank up', 25, 0.93]];
  var items = stage.querySelectorAll('.xp-legend li'), numEl = document.getElementById('xpn'), lvEl = document.getElementById('xplv');
  var level = 7, total = 0, step = -1, stepAt = 0, from = 0, to = 0, phase = 'pour';
  var begin = function (now) { stepAt = now; };
  var setItems = function (n) { items.forEach(function (li, i) { li.classList.toggle('on', i < n); li.classList.toggle('now', i === n - 1); }); };
  var ease = function (x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  var script = function (now) {
    var el = (now - stepAt) / 1000 * SPEED;
    if (phase === 'pour') {
      if (step >= 0) fluid.level = from + (to - from) * ease(el / 0.9);
      if (el >= (step < 0 ? 0.6 : 1.15)) {
        step++;
        if (step >= STEPS.length) { phase = 'hold'; stepAt = now; fluid.flash = 1.2; level++; lvEl.textContent = 'LEVEL ' + level; stage.classList.add('up'); return; }
        // A colour begins at the surface as it is now.
        from = fluid.level; to = STEPS[step][2];
        for (var i = step; i < 5; i++) fluid.edges[i] = 2;
        fluid.edges[step] = from <= 0.002 ? -1 : from;
        fluid.amp = 0.05; fluid.flash = 0.55;
        total += STEPS[step][1]; numEl.textContent = total;
        setItems(step + 1);
        stepAt = now;
      }
    } else if (phase === 'hold') {
      if (el > 2.4) {
        phase = 'drain'; stepAt = now; from = fluid.level;
      }
    } else if (phase === 'drain') {
      fluid.level = from * (1 - ease(el / 0.7));
      if (el >= 0.7) {
        fluid.level = 0; fluid.edges = [2, 2, 2, 2, 2]; total = 0; numEl.textContent = '0'; setItems(0);
        stage.classList.remove('up'); step = -1; phase = 'pour'; stepAt = now;
      }
    }
  };

  var finished = function () {
    fluid.edges = [0.0, 0.12, 0.30, 0.60, 0.76]; fluid.level = 0.93; numEl.textContent = '215'; setItems(5);
  };
  if (reduce) { finished(); requestAnimationFrame(function (n) { t0 = n; draw(n); }); return; }
  setItems(0);
  // Runs only while the tube is on screen.
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      var on = es[0].isIntersecting;
      if (on && !running) { running = true; last = performance.now(); stepAt = last; requestAnimationFrame(frame); }
      else if (!on) running = false;
    }, { rootMargin: '80px' }).observe(stage);
  } else { running = true; stepAt = performance.now(); requestAnimationFrame(frame); }
})();
