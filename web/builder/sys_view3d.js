/* System Builder 3D view: the laid-out system as tubes in WebGL (no library), a "+" button on every open end, picking,
   orbit / pan / zoom by mouse, touch or keyboard, and a scan behind it. DOM code.
   SysView.mount(host, api) -> {draw(scene), fit(), look(name), destroy()}; api: {onPick(id | null, point), onEnd(end), endLabel(end)}. */
(function (root) {
  'use strict';
  const C = root.SysCore, V = C.V;
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; };
  // one part's tubes as triangles; each length of tube carries its own normals, so steps and welds stay crisp
  function partMesh(q, N) {
    const pos = [], nrm = [], idx = [], line = []; N = N || 36;
    q.tubes.forEach(T => {
      const pts = e => { const a = e.d, b = V.cross(e.t, e.d), P = []; for (let i = 0; i <= N; i++) { const h = 2 * Math.PI * i / N, c = Math.cos(h), s = Math.sin(h); P.push([V.add(e.o, V.add(V.mul(a, e.r * e.k * c), V.mul(b, e.r * s))), V.add(V.mul(a, c), V.mul(b, s))]); } return P; };
      const R = T.map(pts);
      for (let j = 1; j < T.length; j++) { const A = T[j - 1], B = T[j], ax = V.sub(B.o, A.o), L = V.len(ax), dr = B.r - A.r, base = pos.length / 3;
        [R[j - 1], R[j]].forEach((P, m) => P.forEach(x => { const t = m ? B.t : A.t; pos.push(...x[0]); nrm.push(...(L < 1e-6 ? V.mul(A.t, dr > 0 ? -1 : 1) : Math.abs(dr) < 1e-6 ? x[1] : V.unit(V.sub(V.mul(x[1], L), V.mul(t, dr))))); }));
        for (let i = 0; i < N; i++) { const a = base + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } }
      T.forEach((e, j) => { if (j === 0 || j === T.length - 1 || e.weld) for (let i = 0; i < N; i++) line.push(...R[j][i][0], ...R[j][i + 1][0]); });
    });
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint32Array(idx), line: new Float32Array(line) };
  }
  function rayTri(o, d, a, b, c) { const e1 = V.sub(b, a), e2 = V.sub(c, a), p = V.cross(d, e2), det = V.dot(e1, p); if (Math.abs(det) < 1e-12) return Infinity; const t = V.sub(o, a), u = V.dot(t, p) / det; if (u < 0 || u > 1) return Infinity; const q = V.cross(t, e1), v = V.dot(d, q) / det; if (v < 0 || u + v > 1) return Infinity; const s = V.dot(e2, q) / det; return s > 0 ? s : Infinity; }
  function rayMesh(o, d, m) { let b = Infinity; const P = i => [m.pos[3 * i], m.pos[3 * i + 1], m.pos[3 * i + 2]]; if (m.idx) for (let i = 0; i < m.idx.length; i += 3) { const s = rayTri(o, d, P(m.idx[i]), P(m.idx[i + 1]), P(m.idx[i + 2])); if (s < b) b = s; } else for (let i = 0; i < m.pos.length / 3; i += 3) { const s = rayTri(o, d, P(i), P(i + 1), P(i + 2)); if (s < b) b = s; } return b; }
  function rgb(css) { const m = /^#([0-9a-f]{6})$/i.exec(css.trim()); if (m) { const n = parseInt(m[1], 16); return [(n >> 16) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; } const k = (css.match(/[\d.]+/g) || [128, 128, 128]).map(Number); return [k[0] / 255, k[1] / 255, k[2] / 255]; }
  const tok = (n, f) => rgb(getComputedStyle(document.documentElement).getPropertyValue(n).trim() || f);

  function mount(host, api) {
    host.innerHTML = '<canvas tabindex="0" aria-label="3D view of the exhaust. Drag to turn, scroll or pinch to zoom, two fingers or shift-drag to slide, arrow keys to turn, plus and minus to zoom. Click a part to pick it."></canvas><div class="xb-over"></div>';
    const cv = host.firstChild, over = host.lastChild, gl = cv.getContext('webgl', { antialias: true, alpha: true });
    if (!gl || !gl.getExtension('OES_element_index_uint')) { host.innerHTML = '<div class="xb-nogl note warn">This browser cannot show the 3D view. The parts, the losses and the lists below still work.</div>'; return { draw() {}, fit() {}, look() {}, destroy() { host.innerHTML = ''; }, dead: true }; }
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); return x; };
    const pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, 'attribute vec3 p;attribute vec3 n;uniform mat4 m;varying vec3 w;void main(){w=n;gl_Position=m*vec4(p,1.);}'));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec3 w;uniform vec4 c;uniform vec3 e;uniform float f;void main(){if(f>.5){gl_FragColor=vec4(c.rgb*c.a,c.a);return;}vec3 n=normalize(w);float k=abs(dot(n,e));float s=abs(dot(n,normalize(e+vec3(.25,.35,.8))));vec3 q=c.rgb*(.38+.62*k)+vec3(.22)*pow(s,24.);gl_FragColor=vec4(q*c.a,c.a);}'));
    gl.linkProgram(pr); gl.useProgram(pr);
    const aP = gl.getAttribLocation(pr, 'p'), aN = gl.getAttribLocation(pr, 'n'), uM = gl.getUniformLocation(pr, 'm'), uC = gl.getUniformLocation(pr, 'c'), uE = gl.getUniformLocation(pr, 'e'), uF = gl.getUniformLocation(pr, 'f');
    const buf = (d, t) => { const b = gl.createBuffer(); gl.bindBuffer(t || gl.ARRAY_BUFFER, b); gl.bufferData(t || gl.ARRAY_BUFFER, d, gl.STATIC_DRAW); return b; };
    const cam = { at: [600, 0, 500], dist: 2600, yaw: -128, pitch: 24 }; let S = null, M = [], scan = null, scanSrc = null, raf = 0, dead = false, fitted = false;
    const eyeDir = () => { const y = cam.yaw * Math.PI / 180, p = cam.pitch * Math.PI / 180; return [Math.cos(p) * Math.cos(y), Math.cos(p) * Math.sin(y), Math.sin(p)]; };
    const FOV = 30 * Math.PI / 180;
    function view() {
      const w = cv.clientWidth || 1, h = cv.clientHeight || 1, z = eyeDir(), eye = V.add(cam.at, V.mul(z, cam.dist)), x = V.unit(V.cross([0, 0, 1], z)), y = V.cross(z, x), n = cam.dist * 0.02, f = cam.dist * 8 + 20000, t = 1 / Math.tan(FOV / 2), asp = w / h;
      const P = new Float32Array(16); P[0] = t / asp; P[5] = t; P[10] = (f + n) / (n - f); P[11] = -1; P[14] = 2 * f * n / (n - f);
      const W = new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, eye), -V.dot(y, eye), -V.dot(z, eye), 1]);
      return { m: mul(P, W), eye, x, y, z, w, h, t, asp };
    }
    const project = (c, p) => { const m = c.m, q = [0, 1, 3].map(r => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]); return { x: (q[0] / q[2] + 1) / 2 * c.w, y: (1 - q[1] / q[2]) / 2 * c.h, front: q[2] > 0 }; };
    const ray = (c, X, Y) => { const a = (2 * X / c.w - 1) * c.asp / c.t, b = (1 - 2 * Y / c.h) / c.t; return V.unit(V.add(V.add(V.mul(c.x, a), V.mul(c.y, b)), V.mul(c.z, -1))); };
    function bounds() { const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; const eat = (p, r) => { for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], p[k] - r); hi[k] = Math.max(hi[k], p[k] + r); } };
      if (S) { S.layout.parts.forEach(q => q.tubes.forEach(T => T.forEach(e => eat(e.o, e.r)))); S.layout.open.forEach(o => eat(o.F.o, 60)); if (S.target) eat(S.target, 40); } if (lo[0] > hi[0]) eat([0, 0, 500], 300); return { lo, hi }; }
    function framed() { const b = bounds(), c = V.mul(V.add(b.lo, b.hi), 0.5), v = view(), t = Math.tan(FOV / 2); let need = 250;
      for (let i = 0; i < 8; i++) { const p = V.sub([i & 1 ? b.hi[0] : b.lo[0], i & 2 ? b.hi[1] : b.lo[1], i & 4 ? b.hi[2] : b.lo[2]], c), d = V.dot(p, v.z); need = Math.max(need, d + Math.abs(V.dot(p, v.y)) / t, d + Math.abs(V.dot(p, v.x)) / (t * v.asp)); }
      return { at: c, dist: need * 1.18 }; }
    function fit() { Object.assign(cam, framed()); ask(); }
    const LOOK = { three: [-128, 24], side: [-90, 4], top: [-90, 89], rear: [0, 6] };
    function look(k) { [cam.yaw, cam.pitch] = LOOK[k] || LOOK.three; fit(); }
    function ask() { if (!raf && !dead) raf = requestAnimationFrame(paint); }
    function mesh(b, color, alpha) { gl.uniform4f(uC, color[0], color[1], color[2], alpha); gl.uniform1f(uF, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b.p); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ARRAY_BUFFER, b.n); gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.FLOAT, false, 0, 0); if (b.i) { gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, b.i); gl.drawElements(gl.TRIANGLES, b.c, gl.UNSIGNED_INT, 0); } else gl.drawArrays(gl.TRIANGLES, 0, b.c); }
    function lines(b, n, color, alpha) { gl.uniform4f(uC, color[0], color[1], color[2], alpha); gl.uniform1f(uF, 1); gl.disableVertexAttribArray(aN); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.vertexAttribPointer(aP, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.LINES, 0, n); }
    let grid = null, gridKey = '';
    function floor() { const st = S.inch ? 152.4 : 200, b = bounds(), i0 = Math.floor(b.lo[0] / st) - 1, i1 = Math.ceil(b.hi[0] / st) + 1, j0 = Math.floor(b.lo[1] / st) - 1, j1 = Math.ceil(b.hi[1] / st) + 1, k = [st, i0, i1, j0, j1].join();
      if (k !== gridKey) { gridKey = k; const a = []; for (let i = i0; i <= i1; i++) a.push(i * st, j0 * st, 0, i * st, j1 * st, 0); for (let j = j0; j <= j1; j++) a.push(i0 * st, j * st, 0, i1 * st, j * st, 0); if (grid) gl.deleteBuffer(grid.b); grid = { b: buf(new Float32Array(a)), n: a.length / 3, ends: [[i0 * st, (j0 + j1) / 2 * st, 0], [i1 * st, (j0 + j1) / 2 * st, 0]] }; }
      lines(grid.b, grid.n, tok('--muted', '#888888'), 0.28); }
    function paint() {
      raf = 0; if (dead || !S || !cv.clientWidth) return; const dpr = Math.min(2, root.devicePixelRatio || 1), W = Math.round(cv.clientWidth * dpr), H = Math.round(cv.clientHeight * dpr); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
      const c = view(); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 1); gl.enableVertexAttribArray(aP);
      gl.uniformMatrix4fv(uM, false, c.m); gl.uniform3fv(uE, c.z); floor();
      const ink = tok('--ink', '#111111'), acc = tok('--accent', '#935a06');
      M.forEach(m => { const q = S.color(m.id), on = m.id === S.sel; mesh(m.b, on ? acc : q, 1); lines(m.l, m.ln, ink, on ? 0.9 : 0.35); });
      if (scan) { gl.depthMask(false); mesh(scan.b, tok('--faint', '#888888'), 0.3); gl.depthMask(true); }
      place(c);
    }
    // the "+" buttons and the labels follow their points
    function place(c) {
      const B = [...over.querySelectorAll('[data-i]')].map(b => { const o = S.layout.open[+b.dataset.i]; return { b, p: project(c, V.add(o.F.o, V.mul(o.F.t, 45))) }; });
      // ends close together on the screen: their buttons are pushed apart, so each can be pressed
      for (let n = 0; n < 12; n++) B.forEach((a, i) => B.slice(i + 1).forEach(q => { let dx = q.p.x - a.p.x, dy = q.p.y - a.p.y, d = Math.hypot(dx, dy); if (d >= 42) return; if (d < 0.5) { dx = 1; dy = 0; d = 1; } const k = (42.5 - Math.min(d, 42)) / 2 / d; a.p.x -= dx * k; a.p.y -= dy * k; q.p.x += dx * k; q.p.y += dy * k; }));
      B.forEach(a => put(a.b, a.p, c));
      over.querySelectorAll('[data-lab]').forEach(b => { const p = b.dataset.lab === 'front' ? grid.ends[0] : b.dataset.lab === 'rear' ? grid.ends[1] : b.dataset.lab === 'start' ? S.start : S.target; put(b, project(c, p), c); });
    }
    function put(b, p, c) { const ok = p.front && p.x > -40 && p.x < c.w + 40 && p.y > -40 && p.y < c.h + 40; b.style.visibility = ok ? '' : 'hidden'; b.style.transform = 'translate(-50%,-50%) translate(' + p.x.toFixed(1) + 'px,' + p.y.toFixed(1) + 'px)'; }
    function draw(scene) {
      S = scene; M.forEach(m => { gl.deleteBuffer(m.b.p); gl.deleteBuffer(m.b.n); gl.deleteBuffer(m.b.i); gl.deleteBuffer(m.l); });
      M = S.layout.parts.map(q => { const g = partMesh(q); return { id: q.p.id, g, b: { p: buf(g.pos), n: buf(g.nrm), i: buf(g.idx, gl.ELEMENT_ARRAY_BUFFER), c: g.idx.length }, l: buf(g.line), ln: g.line.length / 3 }; });
      if (scanSrc !== S.scan) { scanSrc = S.scan; if (scan) { gl.deleteBuffer(scan.b.p); gl.deleteBuffer(scan.b.n); } scan = null;
        if (S.scan) { const t = S.scan, n = new Float32Array(t.length); for (let i = 0; i < t.length; i += 9) { const k = V.unit(V.cross([t[i + 3] - t[i], t[i + 4] - t[i + 1], t[i + 5] - t[i + 2]], [t[i + 6] - t[i], t[i + 7] - t[i + 1], t[i + 8] - t[i + 2]])); for (let j = 0; j < 3; j++) n.set(k, i + 3 * j); } scan = { m: { pos: t }, b: { p: buf(t), n: buf(n), c: t.length / 3 } }; } }
      over.innerHTML = S.layout.open.map((o, i) => o.done ? '' : '<button type="button" class="xb-plus' + (S.active && S.active.par === o.par && S.active.k === o.k ? ' on' : '') + '" data-i="' + i + '" aria-label="' + api.endLabel(o) + '">+</button>').join('') +
        '<span class="xb-lab" data-lab="front">Front</span><span class="xb-lab" data-lab="rear">Rear</span>' + (S.target ? '<span class="xb-tgt" data-lab="target" title="Where the tip should end"></span>' : '');
      if (!fitted) { fitted = true; look('three'); } else if (scene.changed) { const f = framed(); if (f.dist > cam.dist * 1.05 || f.dist < cam.dist * 0.5) fit(); } ask();   // parts added or taken away: framed again only when they no longer fit, or have become small
    }
    over.addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) api.onEnd(S.layout.open[+b.dataset.i]); });
    /* moving the view */
    const pt = new Map(); let moved = 0, pinch = 0; const slide = (dx, dy) => { const c = view(), k = 2 * cam.dist * Math.tan(FOV / 2) / c.h; cam.at = V.add(cam.at, V.add(V.mul(c.x, -dx * k), V.mul(c.y, dy * k))); };
    const zoom = k => { cam.dist = Math.min(40000, Math.max(120, cam.dist * k)); };
    const turn = (dx, dy) => { cam.yaw -= dx * 0.4; cam.pitch = Math.min(89, Math.max(-89, cam.pitch + dy * 0.4)); };
    cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, [e.clientX, e.clientY]); if (pt.size === 1) moved = 0; pinch = 0; });
    cv.addEventListener('pointermove', e => { const a = pt.get(e.pointerId); if (!a) return; const dx = e.clientX - a[0], dy = e.clientY - a[1]; pt.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
      if (pt.size === 2) { const [p, q] = [...pt.values()], d = Math.hypot(p[0] - q[0], p[1] - q[1]); if (pinch) zoom(pinch / Math.max(d, 1)); pinch = d; slide(dx / 2, dy / 2); } else if (e.shiftKey || e.buttons & 6) slide(dx, dy); else turn(dx, dy); ask(); });
    const up = e => { const had = pt.delete(e.pointerId); pinch = 0; if (!had || pt.size || moved > 6 || e.type !== 'pointerup') return; const R = cv.getBoundingClientRect(), c = view(), d = ray(c, e.clientX - R.left, e.clientY - R.top); let best = Infinity, id = null;
      M.forEach(m => { const s = rayMesh(c.eye, d, m.g); if (s < best) { best = s; id = m.id; } }); let onScan = Infinity; if (scan && S.pickScan) onScan = rayMesh(c.eye, d, scan.m); api.onPick(id, onScan < Infinity ? V.add(c.eye, V.mul(d, onScan)) : null); };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('contextmenu', e => e.preventDefault());
    cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.004)); ask(); }, { passive: false });
    cv.addEventListener('keydown', e => { const k = e.key, m = { ArrowLeft: () => turn(-20, 0), ArrowRight: () => turn(20, 0), ArrowUp: () => turn(0, -20), ArrowDown: () => turn(0, 20), '+': () => zoom(0.85), '=': () => zoom(0.85), '-': () => zoom(1.18) }[k]; if (m) { m(); e.preventDefault(); ask(); } });
    const ro = root.ResizeObserver ? new ResizeObserver(ask) : null; if (ro) ro.observe(cv);
    return { draw, fit, look, snap() { if (raf) cancelAnimationFrame(raf); paint(); return cv.toDataURL('image/png'); }, repaint: ask, cam, destroy() { dead = true; if (ro) ro.disconnect(); const x = gl.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); host.innerHTML = ''; } };
  }
  root.SysView = { mount, partMesh };
})(typeof window !== 'undefined' ? window : globalThis);
