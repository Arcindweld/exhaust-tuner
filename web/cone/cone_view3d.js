/* Cone Builder 3D view: a small WebGL renderer written for this module (no library). Tube surfaces built from the
   parts, picking by colour, orbit / pan / zoom, orthographic or perspective, standard views, a grid with a scale bar,
   wireframe, opacity, section colours, part numbers, the centreline, wheel editing of the picked parts, the start
   position from three clicked points, and pictures. DOM code: it lives in the page.
   window.ConeView3D.mount(hostElement, api) -> {update(), destroy(), ...}; api is given by the page (cone_builder.html). */
(function (root) {
  'use strict';
  const C = root.ConeCore, V = C.vec, D2R = Math.PI / 180;

  /* ---------------- small matrix kit (column-major, as WebGL wants) ---------------- */
  function cvwMul(a, b) { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; }
  function cvwPersp(fovy, asp, n, f) { const t = 1 / Math.tan(fovy / 2), o = new Float32Array(16); o[0] = t / asp; o[5] = t; o[10] = (f + n) / (n - f); o[11] = -1; o[14] = 2 * f * n / (n - f); return o; }
  function cvwOrtho(hw, hh, n, f) { const o = new Float32Array(16); o[0] = 1 / hw; o[5] = 1 / hh; o[10] = -2 / (f - n); o[14] = -(f + n) / (f - n); o[15] = 1; return o; }
  function cvwLook(eye, at, up) {
    const z = V.norm(V.sub(eye, at)), x = V.norm(V.cross(up, z)), y = V.cross(z, x), o = new Float32Array(16);
    o[0] = x[0]; o[4] = x[1]; o[8] = x[2]; o[1] = y[0]; o[5] = y[1]; o[9] = y[2]; o[2] = z[0]; o[6] = z[1]; o[10] = z[2];
    o[12] = -V.dot(x, eye); o[13] = -V.dot(y, eye); o[14] = -V.dot(z, eye); o[15] = 1; return o;
  }
  function cvwXform(m, p) { const x = p[0], y = p[1], z = p[2]; const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w, w]; }
  function cvwInv(m) {
    const a = m, o = new Float32Array(16);
    const b00 = a[0] * a[5] - a[1] * a[4], b01 = a[0] * a[6] - a[2] * a[4], b02 = a[0] * a[7] - a[3] * a[4], b03 = a[1] * a[6] - a[2] * a[5], b04 = a[1] * a[7] - a[3] * a[5], b05 = a[2] * a[7] - a[3] * a[6];
    const b06 = a[8] * a[13] - a[9] * a[12], b07 = a[8] * a[14] - a[10] * a[12], b08 = a[8] * a[15] - a[11] * a[12], b09 = a[9] * a[14] - a[10] * a[13], b10 = a[9] * a[15] - a[11] * a[13], b11 = a[10] * a[15] - a[11] * a[14];
    const det = 1 / (b00 * b11 - b01 * b10 + b02 * b09 + b03 * b08 - b04 * b07 + b05 * b06);
    o[0] = (a[5] * b11 - a[6] * b10 + a[7] * b09) * det; o[1] = (a[2] * b10 - a[1] * b11 - a[3] * b09) * det; o[2] = (a[13] * b05 - a[14] * b04 + a[15] * b03) * det; o[3] = (a[10] * b04 - a[9] * b05 - a[11] * b03) * det;
    o[4] = (a[6] * b08 - a[4] * b11 - a[7] * b07) * det; o[5] = (a[0] * b11 - a[2] * b08 + a[3] * b07) * det; o[6] = (a[14] * b02 - a[12] * b05 - a[15] * b01) * det; o[7] = (a[8] * b05 - a[10] * b02 + a[11] * b01) * det;
    o[8] = (a[4] * b10 - a[5] * b08 + a[7] * b06) * det; o[9] = (a[1] * b08 - a[0] * b10 - a[3] * b06) * det; o[10] = (a[12] * b04 - a[13] * b02 + a[15] * b00) * det; o[11] = (a[9] * b02 - a[8] * b04 - a[11] * b00) * det;
    o[12] = (a[5] * b07 - a[4] * b09 - a[6] * b06) * det; o[13] = (a[0] * b09 - a[1] * b07 + a[2] * b06) * det; o[14] = (a[13] * b01 - a[12] * b03 - a[14] * b00) * det; o[15] = (a[8] * b03 - a[9] * b01 + a[10] * b00) * det;
    return o;
  }

  /* ---------------- meshes of the parts ---------------- */
  /* one part as triangles: positions, normals, indices, and its edge lines (rings and generators) for wireframe */
  function cvwPartMesh(f, design, nRound) {
    const p = f.part, R = C.radii(p, design, 'outside'), pos = [], nrm = [], idx = [], edges = [];
    const N = nRound || 40;
    if (p.kind === 'bend') {
      const A = p.angle * D2R, M = Math.max(4, Math.ceil(p.angle / 7.5));
      for (let j = 0; j <= M; j++) {
        const th = A * j / M, c = V.add(f.o, V.add(V.scale(f.start.n, p.clr * Math.sin(th)), V.scale(f.t, p.clr * (1 - Math.cos(th)))));
        const tg = V.add(V.scale(f.start.n, Math.cos(th)), V.scale(f.t, Math.sin(th))), e1 = V.norm(V.sub(f.t, V.scale(tg, V.dot(f.t, tg)))), e2 = V.cross(tg, e1);
        for (let i = 0; i <= N; i++) { const ph = 2 * Math.PI * i / N, d = V.add(V.scale(e1, Math.cos(ph)), V.scale(e2, Math.sin(ph))); pos.push(...V.add(c, V.scale(d, R.r1))); nrm.push(...d); }
      }
      for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      for (let j = 0; j <= M; j += M) for (let i = 0; i < N; i++) edges.push(j * (N + 1) + i, j * (N + 1) + i + 1);
      for (let i = 0; i < N; i += N / 8) for (let j = 0; j < M; j++) edges.push(j * (N + 1) + i, (j + 1) * (N + 1) + i);
    } else {
      const k = (R.r2 - R.r1) / p.len, T1 = Math.tan(p.a1 * D2R), T2 = Math.tan(p.a2 * D2R), rows = 2;
      for (let j = 0; j <= rows; j++) for (let i = 0; i <= N; i++) {
        const ph = 2 * Math.PI * i / N, c = Math.cos(ph), s = Math.sin(ph);
        const z0 = R.r1 * c * T1 / (1 - k * c * T1), z1 = (p.len - R.r1 * c * T2) / (1 + k * c * T2), z = z0 + (z1 - z0) * j / rows, r = R.r1 + k * z;
        const radial = V.add(V.scale(f.ex, c), V.scale(f.ey, s));
        pos.push(...V.add(f.o, V.add(V.scale(f.z, z), V.scale(radial, r))));
        nrm.push(...V.norm(V.sub(radial, V.scale(f.z, k))));
      }
      for (let j = 0; j < rows; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
      for (let j = 0; j <= rows; j += rows) for (let i = 0; i < N; i++) edges.push(j * (N + 1) + i, j * (N + 1) + i + 1);
      for (let i = 0; i < N; i += N / 8) for (let j = 0; j < rows; j++) edges.push(j * (N + 1) + i, (j + 1) * (N + 1) + i);
    }
    return { pos: new Float32Array(pos), nrm: new Float32Array(nrm), idx: new Uint32Array(idx), edges: new Uint32Array(edges) };
  }
  /* the ray from the eye through a screen point meets a triangle list: the nearest hit, or null */
  function cvwRayHit(o, d, pos, idx) {
    let best = null;
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const e1 = [pos[b] - pos[a], pos[b + 1] - pos[a + 1], pos[b + 2] - pos[a + 2]], e2 = [pos[c] - pos[a], pos[c + 1] - pos[a + 1], pos[c + 2] - pos[a + 2]];
      const pv = V.cross(d, e2), det = V.dot(e1, pv);
      if (Math.abs(det) < 1e-12) continue;
      const tv = [o[0] - pos[a], o[1] - pos[a + 1], o[2] - pos[a + 2]], u = V.dot(tv, pv) / det;
      if (u < 0 || u > 1) continue;
      const qv = V.cross(tv, e1), v = V.dot(d, qv) / det;
      if (v < 0 || u + v > 1) continue;
      const s = V.dot(e2, qv) / det;
      if (s > 1e-6 && (!best || s < best.s)) best = { s, p: V.add(o, V.scale(d, s)) };
    }
    return best;
  }
  function cvwNice(x) { const p = Math.pow(10, Math.floor(Math.log10(x))), n = x / p; return (n < 1.5 ? 1 : n < 3.5 ? 2 : n < 7.5 ? 5 : 10) * p; }
  function cvwCss(name, fallback) { const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim(); return v || fallback; }
  function cvwRgb(css) {
    const m = /^#([0-9a-f]{6})$/i.exec(css); if (m) { const v = parseInt(m[1], 16); return [(v >> 16) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; }
    const r = /rgba?\(([^)]+)\)/.exec(css); if (r) { const q = r[1].split(',').map(Number); return [q[0] / 255, q[1] / 255, q[2] / 255]; }
    return [0.6, 0.6, 0.6];
  }

  /* ---------------- shaders ---------------- */
  const VS_MESH = 'attribute vec3 aP; attribute vec3 aN; uniform mat4 uM; varying vec3 vN; void main(){ vN = aN; gl_Position = uM * vec4(aP, 1.0); }';
  const FS_MESH = 'precision mediump float; varying vec3 vN; uniform vec4 uC; uniform vec3 uL; void main(){ float d = abs(dot(normalize(vN), uL)); gl_FragColor = vec4(uC.rgb * (0.32 + 0.68 * d), uC.a); }';
  const VS_FLAT = 'attribute vec3 aP; uniform mat4 uM; void main(){ gl_Position = uM * vec4(aP, 1.0); }';
  const FS_FLAT = 'precision mediump float; uniform vec4 uC; void main(){ gl_FragColor = uC; }';
  function cvwProgram(gl, vs, fs) {
    const mk = (t, s) => { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(h)); return h; };
    const p = gl.createProgram(); gl.attachShader(p, mk(gl.VERTEX_SHADER, vs)); gl.attachShader(p, mk(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return { p, aP: gl.getAttribLocation(p, 'aP'), aN: gl.getAttribLocation(p, 'aN'), uM: gl.getUniformLocation(p, 'uM'), uC: gl.getUniformLocation(p, 'uC'), uL: gl.getUniformLocation(p, 'uL') };
  }

  const MODES = { a: ['angle', 'the cut angles (both ends; 1 or 2 for one end)', 0.5], r: ['rotation', 'the rotation', 5], l: ['length', 'the length', 1], c: ['seam', 'the seam position', 5], d: ['diameter', 'the diameters (S: the end diameter only)', 0.5] };
  const START_MODES = { a: ['tilt', 'the start face\'s tilt', 1], r: ['spin', 'the start\'s rotation', 5], d: ['move', 'the distance along the start normal', 1] };

  function cvwMount(host, api) {
    const cv = document.createElement('canvas');
    cv.tabIndex = 0; cv.setAttribute('aria-label', '3D view of the design: drag to turn, wheel to zoom, click to pick a part');
    host.appendChild(cv);
    const hud = document.createElement('div'); hud.className = 'cb-hud'; host.appendChild(hud);
    const scale = document.createElement('div'); scale.className = 'cb-scale'; host.appendChild(scale);
    const labels = document.createElement('div'); host.appendChild(labels);
    const gl = cv.getContext('webgl', { preserveDrawingBuffer: true, antialias: true, alpha: false });
    if (!gl) { hud.textContent = 'This browser has no WebGL, so the 3D view cannot be shown.'; return { update() {}, destroy() { host.innerHTML = ''; } }; }
    gl.getExtension('OES_element_index_uint');
    const PM = cvwProgram(gl, VS_MESH, FS_MESH), PF = cvwProgram(gl, VS_FLAT, FS_FLAT);
    const st = {
      target: [0, 0, 0], dist: 1500, yaw: -60 * D2R, pitch: 25 * D2R, persp: true, wire: false, opacity: 1, groupCols: true, nums: true, centre: true, grid: 'XY',
      mode: null, sub: 'both', free: false, pick3: null, drag: null, meshes: [], extras: [], dirty: true, fitted: false, raf: 0
    };
    const bufs = [];
    const mkBuf = (data, target) => { const b = gl.createBuffer(); gl.bindBuffer(target || gl.ARRAY_BUFFER, b); gl.bufferData(target || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); bufs.push(b); return b; };
    function cvwFreeBufs() { bufs.forEach(b => gl.deleteBuffer(b)); bufs.length = 0; }
    /* the toolbar above the view */
    function cvwBar() {
      const el = api.bar(); if (!el) return;
      const b = (k, t, on) => '<button class="cb-btn" type="button" data-v3="' + k + '"' + (on ? ' aria-pressed="true" style="border-color:var(--accent)"' : '') + '>' + t + '</button>';
      el.innerHTML = b('front', 'Front') + b('top', 'Top') + b('right', 'Right') + b('iso', 'Iso') + b('fit', 'Fit') + b('persp', st.persp ? 'Perspective' : 'Orthographic', false) +
        b('wire', 'Wireframe', st.wire) + b('cols', 'Section colours', st.groupCols) + b('nums', 'Numbers', st.nums) + b('centre', 'Centreline', st.centre) +
        '<label class="cb-f"><span>Grid</span><select data-v3s="grid">' + ['XY', 'XZ', 'YZ', 'off'].map(g => '<option' + (st.grid === g ? ' selected' : '') + '>' + g + '</option>').join('') + '</select></label>' +
        '<label class="cb-f"><span>Opacity</span><select data-v3s="opacity">' + [1, 0.75, 0.5, 0.25].map(o => '<option value="' + o + '"' + (st.opacity === o ? ' selected' : '') + '>' + (o * 100) + ' %</option>').join('') + '</select></label>' +
        b('start3', 'Start from 3 points', !!st.pick3) + b('shot', 'Picture') + b('png', 'Save PNG');
    }
    function cvwOnBar(e) {
      const t = e.target.closest('[data-v3]'); if (!t || !host.isConnected) return;
      const k = t.dataset.v3;
      if (k === 'front') { st.yaw = -90 * D2R; st.pitch = 0; }
      else if (k === 'top') { st.yaw = -90 * D2R; st.pitch = 89.9 * D2R; }
      else if (k === 'right') { st.yaw = 0; st.pitch = 0; }
      else if (k === 'iso') { st.yaw = -45 * D2R; st.pitch = 35.264 * D2R; }
      else if (k === 'fit') cvwFit();
      else if (k === 'persp') st.persp = !st.persp;
      else if (k === 'wire') st.wire = !st.wire;
      else if (k === 'cols') st.groupCols = !st.groupCols;
      else if (k === 'nums') st.nums = !st.nums;
      else if (k === 'centre') st.centre = !st.centre;
      else if (k === 'start3') { st.pick3 = st.pick3 ? null : []; st.mode = null; }
      else if (k === 'shot') cvwShot(false);
      else if (k === 'png') cvwShot(true);
      cvwBar(); cvwDirty();
    }
    function cvwOnBarSel(e) { const t = e.target.closest('[data-v3s]'); if (!t) return; if (t.dataset.v3s === 'grid') st.grid = t.value; else st.opacity = +t.value; cvwDirty(); }
    const barEl = api.bar();
    if (barEl) { barEl.addEventListener('click', cvwOnBar); barEl.addEventListener('change', cvwOnBarSel); }

    /* ---------- building the scene from the design ---------- */
    function cvwBuild() {
      cvwFreeBufs();
      const d = api.design(), pl = C.place(d);
      st.meshes = pl.map((f, i) => { const m = cvwPartMesh(f, d); return Object.assign(m, { i, f, vb: mkBuf(m.pos), nb: mkBuf(m.nrm), ib: mkBuf(m.idx, gl.ELEMENT_ARRAY_BUFFER), eb: mkBuf(m.edges, gl.ELEMENT_ARRAY_BUFFER), mid: V.lerp(f.o, f.e, 0.5) }); });
      const cl = C.centreline(d), clArr = new Float32Array([].concat(...cl.slice(0, -1).map((q, k) => q.concat(cl[k + 1]))));
      st.centreBuf = { b: mkBuf(clArr), n: clArr.length / 3 };
      /* the comparison design, and the scans or anything else the page adds */
      const pr = api.project(), cmpI = pr && pr.compare;
      st.cmp = null;
      if (cmpI != null && pr.designs[cmpI] && cmpI !== pr.current) {
        const cd = pr.designs[cmpI];
        st.cmp = C.place(cd).map(f => { const m = cvwPartMesh(f, cd, 24); return Object.assign(m, { vb: mkBuf(m.pos), nb: mkBuf(m.nrm), ib: mkBuf(m.idx, gl.ELEMENT_ARRAY_BUFFER) }); });
      }
      st.extras = (api.extras ? api.extras() : []).map((x, k) => Object.assign({}, x, { k, vb: mkBuf(x.pos), nb: mkBuf(x.nrm), ib: mkBuf(x.idx, gl.ELEMENT_ARRAY_BUFFER),
        lite: x.lite ? Object.assign({}, x.lite, { vb: mkBuf(x.lite.pos), nb: mkBuf(x.lite.nrm), ib: mkBuf(x.lite.idx, gl.ELEMENT_ARRAY_BUFFER) }) : null }));
      if (!st.fitted) { cvwFit(); st.fitted = true; }
    }
    function cvwBounds() {
      let a = [Infinity, Infinity, Infinity], b = [-Infinity, -Infinity, -Infinity];
      const add = (pos) => { for (let i = 0; i < pos.length; i += 3) { for (let k = 0; k < 3; k++) { a[k] = Math.min(a[k], pos[i + k]); b[k] = Math.max(b[k], pos[i + k]); } } };
      st.meshes.forEach(m => add(m.pos)); st.extras.forEach(x => add(x.pos));
      if (!isFinite(a[0])) { a = [-100, -100, -100]; b = [100, 100, 100]; }
      return { a, b, c: V.lerp(a, b, 0.5), r: Math.max(50, V.dist(a, b) / 2) };
    }
    function cvwFit() { const bb = cvwBounds(); st.target = bb.c; const asp = Math.max(0.2, (cv.clientWidth || 1) / (cv.clientHeight || 1)); st.dist = bb.r / Math.tan(20 * D2R) * 0.85 / Math.min(1, asp); cvwDirty(); }
    function cvwCamera() {
      const w = Math.max(1, cv.clientWidth), h = Math.max(1, cv.clientHeight), asp = w / h;
      const eye = V.add(st.target, V.scale([Math.cos(st.pitch) * Math.cos(st.yaw), Math.cos(st.pitch) * Math.sin(st.yaw), Math.sin(st.pitch)], st.dist));
      const up = Math.abs(Math.cos(st.pitch)) < 1e-3 ? [Math.cos(st.yaw + Math.PI), Math.sin(st.yaw + Math.PI), 0] : [0, 0, 1];
      const view = cvwLook(eye, st.target, up), far = st.dist * 20 + 10000, near = Math.max(1, st.dist / 500);
      const hh = st.dist * Math.tan(20 * D2R);
      const proj = st.persp ? cvwPersp(40 * D2R, asp, near, far) : cvwOrtho(hh * asp, hh, -far, far);
      return { eye, view, proj, vp: cvwMul(proj, view), w, h, hh };
    }
    function cvwProject(p, cam) { cam = cam || cvwCamera(); const q = cvwXform(cam.vp, p); return { x: (q[0] + 1) / 2 * cam.w, y: (1 - q[1]) / 2 * cam.h, z: q[2], front: q[3] > 0 && q[2] > -1 && q[2] < 1 }; }
    function cvwRay(x, y, cam) {
      cam = cam || cvwCamera();
      const inv = cvwInv(cam.vp), nx = x / cam.w * 2 - 1, ny = 1 - y / cam.h * 2;
      const a = cvwXform(inv, [nx, ny, -1]), b = cvwXform(inv, [nx, ny, 1]);
      return { o: a.slice(0, 3), d: V.norm(V.sub(b.slice(0, 3), a.slice(0, 3))) };
    }

    /* ---------- drawing ---------- */
    function cvwColours() {
      const pal = ['--t1', '--t2', '--t3', '--t4', '--t5', '--t6'].map(n => cvwRgb(cvwCss(n, '#999999')));
      return { pal, acc: cvwRgb(cvwCss('--accent', '#935A06')), sel: cvwRgb(cvwCss('--sel', '#C47A30')), ink: cvwRgb(cvwCss('--ink', '#101010')), grid: cvwRgb(cvwCss('--grid', '#CAD3DA')),
        bg: cvwRgb(cvwCss('--well', '#EEF2F5')), cmp: cvwRgb(cvwCss('--cmp', '#3F5DC8')), bad: [0.86, 0.12, 0.1], warn: [0.95, 0.75, 0.1], muted: cvwRgb(cvwCss('--muted', '#52606A')) };
    }
    function cvwDrawMesh(m, cam, col, alpha, prog) {
      const P = prog || PM;
      gl.useProgram(P.p); gl.uniformMatrix4fv(P.uM, false, cam.vp); gl.uniform4f(P.uC, col[0], col[1], col[2], alpha);
      if (P.uL) gl.uniform3fv(P.uL, V.norm(V.sub(cam.eye, st.target)));
      gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.enableVertexAttribArray(P.aP); gl.vertexAttribPointer(P.aP, 3, gl.FLOAT, false, 0, 0);
      if (P.aN >= 0) { gl.bindBuffer(gl.ARRAY_BUFFER, m.nb); gl.enableVertexAttribArray(P.aN); gl.vertexAttribPointer(P.aN, 3, gl.FLOAT, false, 0, 0); }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.ib); gl.drawElements(gl.TRIANGLES, m.idx.length, gl.UNSIGNED_INT, 0);
      if (P.aN >= 0) gl.disableVertexAttribArray(P.aN);
    }
    function cvwDrawLines(buf, n, cam, col, mode) {
      gl.useProgram(PF.p); gl.uniformMatrix4fv(PF.uM, false, cam.vp); gl.uniform4f(PF.uC, col[0], col[1], col[2], 1);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.enableVertexAttribArray(PF.aP); gl.vertexAttribPointer(PF.aP, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(mode || gl.LINES, 0, n);
    }
    let gridBuf = null;
    function cvwGridLines(cam) {
      if (st.grid === 'off') return null;
      const units = api.units(), size = cam.hh * 2;
      let g = units === 'in' ? cvwNice(size / 10 / 25.4) * 25.4 : cvwNice(size / 10);
      const ax = { XY: [0, 1], XZ: [0, 2], YZ: [1, 2] }[st.grid], n = 14, arr = [];
      const c0 = Math.round(st.target[ax[0]] / g) * g, c1 = Math.round(st.target[ax[1]] / g) * g;
      for (let i = -n; i <= n; i++) {
        const p = [0, 0, 0], q = [0, 0, 0], r = [0, 0, 0], s = [0, 0, 0];
        p[ax[0]] = c0 + i * g; p[ax[1]] = c1 - n * g; q[ax[0]] = c0 + i * g; q[ax[1]] = c1 + n * g;
        r[ax[0]] = c0 - n * g; r[ax[1]] = c1 + i * g; s[ax[0]] = c0 + n * g; s[ax[1]] = c1 + i * g;
        arr.push(...p, ...q, ...r, ...s);
      }
      if (gridBuf) gl.deleteBuffer(gridBuf);
      gridBuf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, gridBuf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(arr), gl.STATIC_DRAW);
      return { b: gridBuf, n: arr.length / 3, g };
    }
    function cvwRender() {
      st.raf = 0;
      if (!host.isConnected) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1), w = Math.max(1, Math.round(cv.clientWidth * dpr)), h = Math.max(1, Math.round(cv.clientHeight * dpr));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
      gl.viewport(0, 0, w, h);
      const K = cvwColours(), cam = cvwCamera(), d = api.design(), sel = new Set(api.sel()), coll = api.collision ? api.collision() : null;
      /* big scans are drawn from their lighter copy while the view is being moved, in full when it rests */
      const moving = !!(st.drag && st.drag.moved) || (Date.now() - (st.wheelAt || 0) < 250);
      if (moving && st.extras.some(x => x.lite)) { clearTimeout(st.restT); st.restT = setTimeout(cvwDirty, 300); }
      gl.clearColor(K.bg[0], K.bg[1], K.bg[2], 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      const gr = cvwGridLines(cam);
      if (gr) cvwDrawLines(gr.b, gr.n, cam, K.grid);
      const gidx = id => Math.max(0, d.groups.findIndex(g => g.id === id));
      const colOf = m => { const p = m.f.part; if (coll && coll[m.i] === 'touch') return K.bad; if (coll && coll[m.i] === 'near') return K.warn; if (sel.has(m.i)) return K.sel; if (p.kind === 'bend') return K.muted; return st.groupCols && p.group != null ? K.pal[gidx(p.group) % K.pal.length] : K.acc; };
      const opaque = st.opacity >= 1;
      if (!opaque) { gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); }
      st.extras.forEach(x => { if (x.alpha < 1) return; cvwDrawMesh(moving && x.lite ? x.lite : x, cam, x.color, 1); });
      if (st.wire) st.meshes.forEach(m => { gl.useProgram(PF.p); gl.uniformMatrix4fv(PF.uM, false, cam.vp); const c = colOf(m); gl.uniform4f(PF.uC, c[0], c[1], c[2], 1); gl.bindBuffer(gl.ARRAY_BUFFER, m.vb); gl.enableVertexAttribArray(PF.aP); gl.vertexAttribPointer(PF.aP, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, m.eb); gl.drawElements(gl.LINES, m.edges.length, gl.UNSIGNED_INT, 0); });
      else st.meshes.forEach(m => cvwDrawMesh(m, cam, colOf(m), st.opacity));
      if (!opaque) { gl.depthMask(true); }
      gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (st.cmp) st.cmp.forEach(m => cvwDrawMesh(m, cam, K.cmp, 0.35));
      st.extras.forEach(x => { if (x.alpha < 1) cvwDrawMesh(moving && x.lite ? x.lite : x, cam, x.color, x.alpha); });
      gl.depthMask(true); gl.disable(gl.BLEND);
      (api.paths ? api.paths() : []).forEach(pth => {
        if (!pth || pth.length < 2) return;
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([].concat(...pth)), gl.STATIC_DRAW);
        gl.disable(gl.DEPTH_TEST); cvwDrawLines(b, pth.length, cam, K.bad, gl.LINE_STRIP); gl.enable(gl.DEPTH_TEST); gl.deleteBuffer(b);
      });
      if (st.centre && st.centreBuf) { gl.disable(gl.DEPTH_TEST); cvwDrawLines(st.centreBuf.b, st.centreBuf.n, cam, K.ink); gl.enable(gl.DEPTH_TEST); }
      const marks = (st.pick3 || []).concat(st.marks || []);
      if (marks.length) {
        const arr = new Float32Array([].concat(...marks.map(p => [p[0] - 5, p[1], p[2], p[0] + 5, p[1], p[2], p[0], p[1] - 5, p[2], p[0], p[1] + 5, p[2], p[0], p[1], p[2] - 5, p[0], p[1], p[2] + 5])));
        const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, arr, gl.STATIC_DRAW); gl.disable(gl.DEPTH_TEST); cvwDrawLines(b, arr.length / 3, cam, K.bad); gl.enable(gl.DEPTH_TEST); gl.deleteBuffer(b);
      }
      /* numbers and the scale cvwBar over the canvas */
      labels.innerHTML = st.nums ? st.meshes.map(m => { const q = cvwProject(m.mid, cam); return q.front ? '<div class="cb-lbl" style="left:' + q.x.toFixed(1) + 'px;top:' + q.y.toFixed(1) + 'px">' + (m.i + 1) + '</div>' : ''; }).join('') : '';
      if (gr) scale.innerHTML = 'Grid ' + st.grid + ': ' + api.fmt(gr.g, 1) + '<i style="width:' + Math.max(8, gr.g / (cam.hh * 2) * cam.h).toFixed(0) + 'px"></i>';
      else scale.innerHTML = '';
      cvwHudText();
    }
    function cvwHudText() {
      let t;
      if (st.pick3) t = 'Start from three points: click point ' + (st.pick3.length + 1) + ' of 3 on the flange (a scan or a part). Esc stops.';
      else if (st.mode && st.mode.start) t = 'Start position: turn the wheel to change ' + START_MODES[st.mode.key][1] + '; F flips the flow; Esc stops.';
      else if (st.mode) t = 'Turn the wheel to change ' + MODES[st.mode.key][1] + (st.free ? ', apart from the rest (F)' : '') + '. Shift for fine steps. Esc stops.';
      else t = (api.sel().length ? api.sel().length + ' picked. ' : 'Click a part to pick it (Ctrl or Shift for more). ') + 'Keys: A angles, R rotation, L length, C seam, D diameter, then the wheel; + adds a cone, - removes; Space fits.';
      hud.textContent = t;
    }
    function cvwDirty() { if (!st.raf) st.raf = requestAnimationFrame(cvwRender); }

    /* ---------- picking ---------- */
    let pickFb = null, pickTex = null, pickRb = null, pickW = 0, pickH = 0;
    function cvwPickAt(x, y) {
      const cam = cvwCamera(), w = Math.max(1, Math.round(cam.w)), h = Math.max(1, Math.round(cam.h));
      if (!pickFb || pickW !== w || pickH !== h) {
        if (pickFb) { gl.deleteFramebuffer(pickFb); gl.deleteTexture(pickTex); gl.deleteRenderbuffer(pickRb); }
        pickFb = gl.createFramebuffer(); pickTex = gl.createTexture(); pickRb = gl.createRenderbuffer(); pickW = w; pickH = h;
        gl.bindTexture(gl.TEXTURE_2D, pickTex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
        gl.bindRenderbuffer(gl.RENDERBUFFER, pickRb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
        gl.bindFramebuffer(gl.FRAMEBUFFER, pickFb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pickTex, 0); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, pickRb);
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, pickFb); gl.viewport(0, 0, w, h);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND);
      const idc = id => [(id & 255) / 255, ((id >> 8) & 255) / 255, ((id >> 16) & 255) / 255];
      st.meshes.forEach(m => cvwDrawMesh(m, cam, idc(m.i + 1), 1, PF));
      st.extras.forEach(x => cvwDrawMesh(x, cam, idc(100000 + x.k), 1, PF));
      const px = new Uint8Array(4); gl.readPixels(Math.round(x), Math.round(h - y), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); cvwDirty();
      const id = px[0] | (px[1] << 8) | (px[2] << 16);
      if (!id) return null;
      const r = cvwRay(x, y, cam);
      if (id >= 100000) { const x0 = st.extras[id - 100000]; const hit = x0 && cvwRayHit(r.o, r.d, x0.pos, x0.idx); return { kind: 'extra', index: id - 100000, ref: x0 && x0.ref, point: hit ? hit.p : null }; }
      const m = st.meshes[id - 1], hit = m && cvwRayHit(r.o, r.d, m.pos, m.idx);
      return { kind: 'part', index: id - 1, point: hit ? hit.p : null };
    }

    /* ---------- the mouse, the wheel and the keys ---------- */
    function cvwBtnRole(b, ev) { const s = api.set(); if (ev.shiftKey && b === 0) return 'pan'; if (b === +s.mouseRotate) return 'rotate'; if (b === +s.mousePan) return 'pan'; return b === 1 ? 'pan' : null; }
    function cvwOnDown(e) { cv.focus({ preventScroll: true }); st.drag = { x: e.clientX, y: e.clientY, b: e.button, role: cvwBtnRole(e.button, e), moved: false, shift: e.shiftKey, ctrl: e.ctrlKey || e.metaKey }; cv.setPointerCapture(e.pointerId); }
    function cvwOnMove(e) {
      const g = st.drag; if (!g) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.moved && Math.hypot(dx, dy) < 4) return;
      g.moved = true; g.x = e.clientX; g.y = e.clientY;
      if (st.extDrag && st.extDrag(dx, dy, e)) { cvwDirty(); return; }
      if (g.role === 'rotate') { st.yaw -= dx * 0.008; st.pitch = Math.max(-89.9 * D2R, Math.min(89.9 * D2R, st.pitch + dy * 0.008)); }
      else if (g.role === 'pan') { const cam = cvwCamera(), k = cam.hh * 2 / cam.h, fwd = V.norm(V.sub(st.target, cam.eye)), right = V.norm(V.cross(fwd, [0, 0, 1])), up = V.cross(right, fwd); st.target = V.add(st.target, V.add(V.scale(right, -dx * k), V.scale(up, dy * k))); }
      cvwDirty();
    }
    function cvwOnUp(e) {
      const g = st.drag; st.drag = null;
      if (g && g.moved) cvwDirty();
      if (!g || g.moved) return;
      const rect = cv.getBoundingClientRect(), x = e.clientX - rect.left, y = e.clientY - rect.top;
      const hit = cvwPickAt(x, y);
      if (st.pick3) {
        if (!hit || !hit.point) { api.say('Click on a surface: that spot has nothing under it.', true); return; }
        st.pick3.push(hit.point);
        if (st.pick3.length === 3) { const pts = st.pick3; st.pick3 = null; if (api.exec('Start from three points', d => C.startFrom(d, { points: pts }))) { st.mode = { key: 'a', start: true }; api.say('The design now starts at the flange. Wheel with A, R or D to tilt, turn or move it; F flips the flow.'); } cvwBar(); }
        cvwDirty(); return;
      }
      if (st.extClick && st.extClick(hit, e)) { cvwDirty(); return; }
      if (!hit || hit.kind !== 'part') { if (!g.ctrl && !g.shift) api.setSel([]); cvwDirty(); return; }
      let s = api.sel();
      if (g.ctrl || g.shift) { const k = s.indexOf(hit.index); if (k >= 0) s.splice(k, 1); else s.push(hit.index); } else s = [hit.index];
      api.setSel(s); cvwDirty();
    }
    function cvwOnWheel(e) {
      e.preventDefault();
      const dir = e.deltaY < 0 ? 1 : -1, fine = e.shiftKey ? 0.2 : 1;
      if (st.extWheel && st.extWheel(dir, fine, e)) { cvwDirty(); return; }
      if (st.mode && st.mode.start) {
        const sm = START_MODES[st.mode.key]; const o = {}; o[sm[0]] = dir * sm[2] * fine;
        api.exec('Start position', d => C.startFrom(d, o)); return;
      }
      if (st.mode) {
        const s = api.sel(); if (!s.length) { api.say('Pick a part first: click it.', true); return; }
        const m = MODES[st.mode.key], step = dir * m[2] * fine;
        let key = st.mode.key === 'a' ? (st.sub === '1' ? 'a1' : st.sub === '2' ? 'a2' : 'ang') : st.mode.key === 'r' ? 'rot' : st.mode.key === 'l' ? 'len' : st.mode.key === 'c' ? 'seam' : (st.sub === 's' ? 'd2' : 'd');
        api.exec('Change ' + m[0], d => st.free ? C.ops.free(d, s, key, step) : C.ops.nudge(d, s, key, step));
        return;
      }
      st.dist *= Math.pow(1.12, -dir * fine); st.wheelAt = Date.now(); cvwDirty();
    }
    function cvwOnKey(e) {
      if (e.target !== cv) return;
      const k = e.key.toLowerCase();
      if (e.ctrlKey || e.metaKey) return;
      if (st.extKey && st.extKey(k, e)) { e.preventDefault(); cvwDirty(); return; }
      if (k === 'escape') { st.mode = null; st.pick3 = null; st.free = false; cvwBar(); }
      else if (k === ' ') cvwFit();
      else if (st.mode && st.mode.start && (k === 'a' || k === 'r' || k === 'd')) st.mode = { key: k, start: true };
      else if (st.mode && st.mode.start && k === 'f') api.exec('Flip the start', d => C.startFrom(d, { flip: true }));
      else if (MODES[k]) { st.mode = { key: k }; st.sub = 'both'; }
      else if (st.mode && (k === '1' || k === '2')) st.sub = k;
      else if (st.mode && k === 's' && st.mode.key === 'd') st.sub = 's';
      else if (k === 'f') st.free = !st.free;
      else if (k === '+' || k === '=') { const s = api.sel(); api.exec('Add cone', d => C.ops.add(d, s.length ? s[s.length - 1] : d.parts.length - 1)); }
      else if (k === '-') { const s = api.sel(); if (s.length) { api.exec('Remove', d => C.ops.remove(d, s)); api.setSel([]); } }
      else return;
      e.preventDefault(); cvwDirty();
    }
    function cvwShot(png) {
      cvwRender();
      if (png) { cv.toBlob(b => b.arrayBuffer().then(ab => api.save('3D view.png', new Uint8Array(ab), 'image/png')), 'image/png'); return; }
      const url = cv.toDataURL('image/jpeg', 0.9);
      api.addImage({ jpeg: url.split(',')[1], w: cv.width, h: cv.height, caption: api.design().name + ', 3D view' });
    }
    cv.addEventListener('pointerdown', cvwOnDown); cv.addEventListener('pointermove', cvwOnMove); cv.addEventListener('pointerup', cvwOnUp);
    cv.addEventListener('wheel', cvwOnWheel, { passive: false }); cv.addEventListener('keydown', cvwOnKey); cv.addEventListener('contextmenu', e => e.preventDefault());
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(cvwDirty) : null; if (ro) ro.observe(host);
    const mo = new MutationObserver(cvwDirty); mo.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    cvwBar();
    const view = {
      update() { cvwBuild(); cvwBar(); cvwDirty(); },
      destroy() { if (ro) ro.disconnect(); mo.disconnect(); if (barEl) { barEl.removeEventListener('click', cvwOnBar); barEl.removeEventListener('change', cvwOnBarSel); } cvwFreeBufs(); host.innerHTML = ''; },
      fit: cvwFit, render: cvwRender, pickAt: cvwPickAt, project: p => cvwProject(p), ray: (x, y) => cvwRay(x, y), state: st, canvas: cv,
      partScreen(i) { const m = st.meshes[i]; return m ? cvwProject(m.mid) : null; },
      setMode(k, sub) { st.mode = k ? { key: k } : null; st.sub = sub || 'both'; cvwHudText(); },
      setView(yawDeg, pitchDeg) { st.yaw = yawDeg * D2R; st.pitch = pitchDeg * D2R; cvwDirty(); }
    };
    return view;
  }
  root.ConeView3D = { mount: cvwMount, partMesh: cvwPartMesh, rayHit: cvwRayHit };
}(typeof self !== 'undefined' ? self : this));
