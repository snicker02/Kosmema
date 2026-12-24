// Kosmema — decorative shape sketching: every stroke lays down stamped shapes, lines and webs.
// A spiritual successor to Deco Sketch by Ben Guerrette. WebGL1, no dependencies; desktop / phone UI from snicker-kit.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)
import { Renderer, SHADER_BLENDS } from './engine/gl.js?v=3.12.0';
import { StrokeGen, STROKE_KEYS, wallpaperLattice } from './engine/stamps.js?v=3.12.0';
import { Photo, decodeImage } from './engine/photo.js?v=3.12.0';
import { BRUSHES, BRUSH_BY_ID, BRUSH_DEFAULTS, DEFAULT_BRUSH, CATEGORIES, PALETTES } from './engine/brushes.js?v=3.12.0';
import { sections, RANDOM_SECTIONS, DICE_SECTIONS, groupsOf } from './engine/params.js?v=3.12.0';
import { buildField, traceLines } from './engine/auto.js?v=3.12.0';
import { spiroCurve, spiroOpts } from './engine/spiro.js?v=3.12.0';
import { Recorder, recordingSupport } from './engine/recorder.js?v=3.12.0';
import { DrawBar, symIcon } from './ui/drawbar.js?v=3.12.0';
import { hexRgb, rgbHex, hslRgb, clamp, mulberry32, SHAPES, SHAPE_GROUPS, WP_RECT } from './engine/util.js?v=3.12.0';

const APP = 'Kosmema', VERSION = '3.12.0';
const $ = (id) => document.getElementById(id);
const gridOv = $('gridov');
const stage = $('stage'), cv = $('gl'), cursorEl = $('cursor'), hintEl = $('hint'), guides = $('guides');
const fileIn = $('file'), recBadge = $('recBadge'), recTime = $('recTime');
const store = {
  get(k, d) { try { const v = localStorage.getItem(APP + '.' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(APP + '.' + k, JSON.stringify(v)); } catch (e) { /* full or blocked */ } }
};

if (!window.SnickerKit) {
  document.body.insertAdjacentHTML('afterbegin', '<p style="padding:30px;font:15px system-ui;color:#ddd;background:#111;margin:0">The controls (kit/snicker-kit.js) did not load.</p>');
  throw new Error('snicker-kit missing');
}

let R;
try { R = new Renderer(cv); } catch (e) {
  hintEl.textContent = 'Kosmema needs WebGL: ' + e.message;
  hintEl.classList.add('err');
  throw e;
}

// ───────────────────────── document state ─────────────────────────
const doc = { W: 2048, H: 2048, strokes: [], layers: {} };   // layers: per-layer settings (repeats, shown) by layer number
let photo = null;
let undoSt = [], redoSt = [];
let tool = 'draw';
let curPoly = null;          // open polyline stroke
let echoBreak = 0;           // echo rays only reach back to strokes from this index on (New line)
let colorIdx = 0;            // 'Next swatch' colour mode: swatch of the next stroke
let dirty = false;
let loading = false;
let kit = null;
let bar = null;              // the buttons on the picture (ui/drawbar.js)
const shows = (id) => !!kit && kit.itemShown(id);
const view = { ox: 0, oy: 0, z: 1, fitted: true };
const dpr = () => Math.min(window.devicePixelRatio || 1, 2.5);

const gradCache = new Map();
function gradLut(v) {
  const key = JSON.stringify(v || null);
  let l = gradCache.get(key);
  if (!l) {
    if (v && v.stops && v.stops.length) l = SnickerKit.gradLut(v, 256);
    else { l = new Uint8ClampedArray(1024); for (let i = 0; i < 256; i++) { const c = hslRgb([i / 256, 0.8, 0.55]); l[i * 4] = c[0] * 255; l[i * 4 + 1] = c[1] * 255; l[i * 4 + 2] = c[2] * 255; l[i * 4 + 3] = 255; } }
    if (gradCache.size > 40) gradCache.clear();
    gradCache.set(key, l);
  }
  return l;
}
function env(W = doc.W, H = doc.H) {
  const S = Math.min(W, H), ax = W / S, ay = H / S;
  return {
    S, ax, ay, gradLut,
    samplePhoto: photo ? (x, y, r) => photo.sample(x / ax, y / ay, r / ax) : null
  };
}
const blendOf = (st) => (st.tool === 'erase' ? 'erase' : st.s.blend || 'normal');
const LENS_IDX = { zoom: 1, shift: 2, mirror: 3, rotate: 4, invert: 5, kaleido: 6, swirl: 7 };
// per-stroke shader extras: lens (photo inside shapes) and glow strength
const lensOf = (st) => {
  const lens = photo && st.s.lens && LENS_IDX[st.s.lens];
  const glow = st.s.glow > 0 ? st.s.glow : 0;
  if (!lens && !glow) return null;
  return { mode: lens ? LENS_IDX[st.s.lens] : 0, amt: st.s.lensAmt, pm: photo ? photo.pm : [1, 1, 0, 0], glow };
};
function snapshot() {
  const s = {};
  for (const k of STROKE_KEYS) { const v = kit.values[k]; s[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; }
  return s;
}

// ───────────────────────── canvas + rendering ─────────────────────────
const SHAPE_ASPECT = { square: 1, portrait: 3 / 4, landscape: 4 / 3, wide: 16 / 9, tall: 9 / 16 };
function canvasAspect() {
  const sh = kit.get('canvasShape');
  if (sh === 'photo') return photo ? photo.aspect : 1;
  return SHAPE_ASPECT[sh] || 1;
}
function rebuildCanvas() {
  const A = canvasAspect();
  const L = Math.min(+kit.get('canvasRes') || 2048, R.maxSize);
  let W, H;
  if (A >= 1) { W = L; H = Math.max(16, Math.round(L / A)); } else { H = L; W = Math.max(16, Math.round(L * A)); }
  doc.W = W; doc.H = H;
  try { R.setArtSize(W, H); } catch (e) {
    kit.toast(e.message + ' Using 2048.');
    const k = 2048 / Math.max(W, H); doc.W = W = Math.round(W * k); doc.H = H = Math.round(H * k); R.setArtSize(W, H);
  }
  if (photo) photo.fit(W / H);
  renderAll();
  fitView();
  updateGuides();
}
// ───────────────────────── grow-in animation ─────────────────────────
// New stamps first appear on top of the canvas, growing in over Grow time, then settle into the art layer.
let growing = [];   // { stamps, S, blend, lens, t0 }
let growRaf = 0;
const easeOf = {
  smooth: (t) => 1 - Math.pow(1 - t, 3),
  spin: (t) => 1 - Math.pow(1 - t, 3),
  pop: (t) => { const c1 = 1.9, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
};
function emitStamps(stamps, S, st) {
  if (st && !lyOf(layerOf(st)).lyShow) return;   // drawing on a hidden layer: kept, not shown
  if (!stamps || !stamps.length) return;
  const blend = blendOf(st), lens = lensOf(st);
  if (!kit.get('grow') || blend === 'erase' || livingRaf) { R.drawStamps(stamps, S, blend, null, lens); return; }
  growing.push({ stamps, S, blend, lens, t0: clockNow() });
  if (!growRaf) growRaf = requestAnimationFrame(growTick);
}
function growTick(now) {
  growRaf = 0;
  const dur = kit.get('growMs');
  while (growing.length && now - growing[0].t0 >= dur) {
    const g = growing.shift();
    R.drawStamps(g.stamps, g.S, g.blend, null, g.lens);
  }
  requestDraw();
  if (growing.length) growRaf = requestAnimationFrame(growTick);
}
function flushGrowing() {
  for (const g of growing) R.drawStamps(g.stamps, g.S, g.blend, null, g.lens);
  growing = [];
}
function grownStamps(g, now) {
  const t = Math.min(1, Math.max(0, (now - g.t0) / kit.get('growMs')));
  const style = kit.get('growStyle'), k = Math.max(0.001, (easeOf[style] || easeOf.smooth)(t));
  const spin = style === 'spin' ? (1 - t) * (1 - t) * Math.PI * 1.5 : 0;
  return g.stamps.map((s) => (s.k === 1
    ? Object.assign({}, s, { x2: s.x + (s.x2 - s.x) * Math.min(k, 1), y2: s.y + (s.y2 - s.y) * Math.min(k, 1) })
    : Object.assign({}, s, { r: s.r * k, wl: s.wl * Math.min(k, 1), rot: s.rot + spin })));
}

// the clock animations read: real time, or while a video renders off-screen, the time of the frame being rendered
let vnow = null;
function clockNow() { return vnow != null ? vnow : performance.now(); }
function renderAll() {
  growing = [];
  if (livingRaf) { requestDraw(); return; }   // the living animation redraws everything each frame
  R.clear(R.art);
  L3.all = true;
  const e = env();
  drawLayers2D(null, e, (st) => new StrokeGen(st, e).all());
  requestDraw();
}
function compositeOpts(forExport) {
  return {
    bg: hexRgb(kit.get('bg')),
    photoA: photo ? (forExport && shows('photoExp') ? kit.get('photoExp') : kit.get('photoA')) : 0,
    pm: photo ? photo.pm : [1, 1, 0, 0],
    paste: [0.16, 0.16, 0.175],
    grain: kit.get('grain'), mottle: kit.get('mottle'),
    bg2: hexRgb(kit.get('bg2')), bgMode: { solid: 0, vertical: 1, radial: 2 }[kit.get('bgMode')] || 0
  };
}

let drawQueued = false, preview = null, previewSt = null;
function requestDraw() { if (!drawQueued) { drawQueued = true; requestAnimationFrame(drawNow); } }
function drawNow() {
  drawQueued = false;
  if (R.lost) return;
  if (kit.get('view3d')) {
    draw3D(null, cv.width, cv.height, false);
    if (liveRec) captureFrame();
    if (kit.get('d3Sway') > 0 && !livingRaf) requestDraw();   // keep swaying
    return;
  }
  const o = compositeOpts(false);
  o.off = [view.ox, view.oy, view.z];
  R.composite(null, cv.width, cv.height, o);
  if (growing.length) { const now = clockNow(); for (const g of growing) R.overlay(grownStamps(g, now), g.S, view, g.lens); }
  if (preview && preview.length) R.overlay(preview, Math.min(doc.W, doc.H), view, previewSt ? lensOf(previewSt) : null);
  if (liveRec) captureFrame();
}

// ───────────────────────── view: fit, zoom, pan ─────────────────────────
function fitView() {
  const cw = cv.width, ch = cv.height;
  if (!cw || !ch) return;
  const m = (document.body.classList.contains('tabbed') ? 8 : 28) * dpr();
  const room = bar ? bar.room() * dpr() : 0, my = room ? Math.min(m, 10 * dpr()) : m;   // the page ends above the buttons of Simple
  view.z = Math.max(0.01, Math.min((cw - 2 * m) / doc.W, (ch - room - 2 * my) / doc.H));
  view.ox = (cw - doc.W * view.z) / 2;
  view.oy = (ch - room - doc.H * view.z) / 2;
  view.fitted = true;
  requestDraw(); updateGuides(); updateCursor();
}
function zoomAt(sx, sy, k) {
  const z = clamp(view.z * k, 0.02, 40);
  k = z / view.z;
  view.ox = sx - (sx - view.ox) * k;
  view.oy = sy - (sy - view.oy) * k;
  view.z = z; view.fitted = false;
  requestDraw(); updateGuides(); updateCursor();
}
function panBy(dx, dy) { view.ox += dx; view.oy += dy; view.fitted = false; requestDraw(); updateGuides(); }
function resize() {
  const r = stage.getBoundingClientRect(), d = dpr();
  const w = Math.max(1, Math.round(r.width * d)), h = Math.max(1, Math.round(r.height * d));
  if (w === cv.width && h === cv.height) return;
  const cx = (cv.width / 2 - view.ox) / view.z, cy = (cv.height / 2 - view.oy) / view.z;
  cv.width = w; cv.height = h;
  if (view.fitted) fitView();
  else { view.ox = w / 2 - cx * view.z; view.oy = h / 2 - cy * view.z; requestDraw(); updateGuides(); }
}
new ResizeObserver(resize).observe(stage);

const toScreen = (e) => { const r = cv.getBoundingClientRect(), d = dpr(); return [(e.clientX - r.left) * d, (e.clientY - r.top) * d]; };
const toArt = (sx, sy) => kit && kit.get('view3d') ? toArt3D(sx, sy) : [(sx - view.ox) / view.z / doc.W, (sy - view.oy) / view.z / doc.H];

// ───────────────────────── strokes ─────────────────────────
let live = null;   // { st, gen, t0, sm:[x,y], e }
function echoAnchor() {
  for (let i = doc.strokes.length - 1; i >= Math.max(0, echoBreak); i--) {
    const s = doc.strokes[i];
    if (s.s.path === 'echo' && !s.poly && s.pts.length >= 4) return [s.pts[s.pts.length - 4], s.pts[s.pts.length - 3]];
  }
  return null;
}
function newStroke(extra) {
  const s = snapshot();
  const st = Object.assign({ tool: tool === 'erase' ? 'erase' : 'draw', s, seed: (Math.random() * 4294967296) >>> 0, pts: [], layer: +kit.get('layer') || 1 }, extra);
  if (s.cmode === 'next') { st.ci = colorIdx % 5; colorIdx++; }
  if (kit.get('view3d') && kit.get('d3Face')) st.plane = facingPlane();   // drawn in 3D: on a sheet facing the view
  if (s.path === 'echo' && !st.poly) { const o = echoAnchor(); if (o) st.origin = o; }
  return st;
}
function startStroke(nx, ny, p) {
  if (spiroShow) { spiroShow = false; updateGuides(); }
  if (curPoly) endPoly();
  if (tool === 'erase') flushGrowing();   // settle growing shapes first, so the eraser reaches them
  const st = newStroke();
  st.live = true;   // still being drawn: end-of-stroke extras (the Arcs-in-a-triangle outline) wait for release
  doc.strokes.push(st);
  const guide = shiftDown ? 'line' : kit.get('guide');
  live = { st, e: env(), t0: performance.now(), sm: [nx, ny], frame: st.s.path === 'frame', guide: st.s.path === 'frame' ? 'free' : guide, a: [nx, ny] };
  live.gen = new StrokeGen(st, live.e);
  previewSt = st;
  pushPoint(nx, ny, p, 0);
  hideHint();
}
// straight line or circle / arc from the press point to the pointer, as evenly spaced points (made in su space)
function guidePoints(mode, a, b) {
  const e = live.e, ax = e.ax, ay = e.ay;
  const x0 = a[0] * ax, y0 = a[1] * ay;
  let dx = b[0] * ax - x0, dy = b[1] * ay - y0;
  const len = Math.hypot(dx, dy);
  let ang = Math.atan2(dy, dx);
  const snap = +kit.get('angleSnap');
  if (snap > 0) ang = Math.round(ang / ((snap * Math.PI) / 180)) * ((snap * Math.PI) / 180);
  const pts = [], step = 0.004, speed = 0.6;
  const push = (x, y, d) => pts.push(+(x / ax).toFixed(5), +(y / ay).toFixed(5), Math.round((d / speed) * 1000), 0.5);
  if (len < 1e-4) { push(x0, y0, 0); return pts; }
  if (mode === 'line') {
    const n = Math.max(1, Math.ceil(len / step));
    for (let i = 0; i <= n; i++) { const f = (i / n) * len; push(x0 + Math.cos(ang) * f, y0 + Math.sin(ang) * f, f); }
  } else {
    const sweep = (Math.min(360, Math.max(10, kit.get('arcSweep'))) * Math.PI) / 180;
    const a0 = sweep >= Math.PI * 2 - 1e-3 ? ang : ang - sweep / 2;
    const n = Math.max(24, Math.ceil((len * sweep) / step));
    for (let i = 0; i <= n; i++) { const t = a0 + (sweep * i) / n; push(x0 + Math.cos(t) * len, y0 + Math.sin(t) * len, (len * sweep * i) / n); }
  }
  return pts;
}
function pushPoint(nx, ny, p, t) {
  const st = live.st;
  if (live.guide === 'line' || live.guide === 'circle') {   // preview until release
    st.pts = guidePoints(live.guide, live.a, [nx, ny]);
    preview = st.pts.length >= 8 ? new StrokeGen(st, live.e).all() : null;
    requestDraw();
    return;
  }
  if (live.frame) {   // a Deco frame only needs the two corners; show it as a preview until release
    if (st.pts.length >= 8) st.pts.length = 4;
    st.pts.push(+nx.toFixed(5), +ny.toFixed(5), Math.round(t), +p.toFixed(3));
    preview = st.pts.length >= 8 ? new StrokeGen(st, live.e).all() : null;
    requestDraw();
    return;
  }
  st.pts.push(+nx.toFixed(5), +ny.toFixed(5), Math.round(t), +p.toFixed(3));
  emitStamps(live.gen.feed(st.pts.length >> 2), live.e.S, st);
  if (st.s.path === 'fan' && st.s.fanEdge === 'tri') { const tp = live.gen.tip(); preview = tp.length ? tp : null; }
  requestDraw();
}
function moveStroke(nx, ny, p, time) {
  if (!live) return;
  if (live.frame || live.guide !== 'free') { pushPoint(nx, ny, p, time - live.t0); return; }
  const sm = kit.get('smooth'), k = 1 - sm;
  live.sm[0] += (nx - live.sm[0]) * k; live.sm[1] += (ny - live.sm[1]) * k;
  pushPoint(live.sm[0], live.sm[1], p, time - live.t0);
}
function endStroke(nx, ny, p, time) {
  if (!live) return;
  delete live.st.live;
  if (live.frame || live.guide !== 'free') {
    if (nx != null) pushPoint(nx, ny, p, time - live.t0);
    preview = null;
    const made = live.st.pts.length >= 8 ? new StrokeGen(live.st, live.e).all() : [];
    if (!made.length) { cancelStroke(); return; }
    emitStamps(made, live.e.S, live.st);
    requestDraw();
  } else if (nx != null && kit.get('smooth') > 0.05) {
    const pts = live.st.pts, n = pts.length;
    if (Math.hypot(nx - pts[n - 4], ny - pts[n - 3]) > 1e-4) pushPoint(nx, ny, p, time - live.t0);
  }
  if (!live.frame && live.guide === 'free') {   // end-of-stroke extras (Arcs in a triangle keeps its outline)
    const tail = live.gen.feed(live.st.pts.length >> 2);
    if (tail.length) emitStamps(tail, live.e.S, live.st);
    preview = null; requestDraw();
  }
  undoSt.push({ t: 'add', st: live.st }); redoSt = [];
  const lay = layerOf(live.st);
  live = null; dirty = true; syncHistory(); syncPolyButtons();
  if (doc.strokes.some((x) => layerOf(x) > lay) || Math.round(lyOf(lay).lyRepeat) > 0 || layerApart(lyOf(lay))) renderAll();   // a layer under others, or one with repeats: redraw in layer order
}
function cancelStroke() {
  if (!live) return;
  const i = doc.strokes.lastIndexOf(live.st);
  if (i >= 0) doc.strokes.splice(i, 1);
  live = null; preview = null; renderAll();
}

// polyline: each tap adds a vertex; Close / New line from the top bar or Enter / N
function polyMode() { return kit.get('path') === 'poly' && (tool === 'draw' || tool === 'erase'); }
function appendVertex(nx, ny) {
  let created = false;
  if (!curPoly || curPoly.closed) {
    curPoly = newStroke({ poly: true, closed: false });
    doc.strokes.push(curPoly); created = true;
  }
  const P = curPoly.pts;
  if (P.length >= 8) {   // tap near the first vertex closes the shape
    const fx = P[0] * doc.W * view.z, fy = P[1] * doc.H * view.z, x = nx * doc.W * view.z, y = ny * doc.H * view.z;
    if (Math.hypot(fx - x, fy - y) < 16 * dpr()) { closePoly(); return; }
  }
  const pt = [+nx.toFixed(5), +ny.toFixed(5), 0, 0.5];
  drawVertex(curPoly, pt);
  undoSt.push({ t: 'vertex', st: curPoly, pt, created }); redoSt = [];
  dirty = true; hideHint(); syncHistory(); syncPolyButtons();
}
function drawVertex(st, pt) {
  const e = env(), g = new StrokeGen(st, e), n = st.pts.length >> 2;
  g.feed(n);
  st.pts.push(...pt);
  emitStamps(g.feed(n + 1), e.S, st);
  requestDraw();
}
function closePoly() {
  if (!curPoly || curPoly.pts.length < 8) { kit.toast('A shape needs at least two points'); return; }
  const P = curPoly.pts, pt = [P[0], P[1], 0, 0.5];
  curPoly.closed = true;
  drawVertex(curPoly, pt);
  undoSt.push({ t: 'close', st: curPoly, pt }); redoSt = [];
  curPoly = null; preview = null; syncHistory(); syncPolyButtons();
}
function endPoly() {
  if (curPoly) { curPoly = null; preview = null; requestDraw(); }
  echoBreak = doc.strokes.length;   // echo rays start fresh too
  syncPolyButtons();
}
function polyPreview(nx, ny) {
  const base = curPoly && !curPoly.closed ? curPoly : { tool, s: snapshot(), seed: 1, pts: [], poly: true, closed: false };
  const tmp = Object.assign({}, base, { pts: base.pts.concat([nx, ny, 0, 0.5]) });
  const g = new StrokeGen(tmp, env()), n = base.pts.length >> 2;
  g.feed(n);
  previewSt = tmp;
  preview = tool === 'erase' ? g.feed(n + 1).map((s) => Object.assign({}, s, { col: [1, 0.3, 0.3], a: 0.5 })) : g.feed(n + 1);
  requestDraw();
}

// ───────────────────────── history ─────────────────────────
function removeStroke(st) { const i = doc.strokes.lastIndexOf(st); if (i >= 0) doc.strokes.splice(i, 1); }
function undo() {
  if (live) return;
  const a = undoSt.pop(); if (!a) return;
  switch (a.t) {
    case 'add': removeStroke(a.st); break;
    case 'vertex': a.st.pts.length -= 4; if (a.created) { removeStroke(a.st); curPoly = null; } else curPoly = a.st; break;
    case 'close': a.st.pts.length -= 4; a.st.closed = false; curPoly = a.st; break;
    case 'clear': doc.strokes = a.prev.slice(); curPoly = null; break;
    case 'batch': { const gone = new Set(a.strokes); doc.strokes = doc.strokes.filter((s) => !gone.has(s)); if (a.replaced) doc.strokes.push(...a.replaced); break; }
    case 'ly': lyRestore(a.before); redoSt.push(a); afterLayerChange(); return;
  }
  redoSt.push(a); preview = null; dirty = true;
  echoBreak = Math.min(echoBreak, doc.strokes.length);
  renderAll(); syncHistory(); syncPolyButtons();
}
function redo() {
  if (live) return;
  const a = redoSt.pop(); if (!a) return;
  switch (a.t) {
    case 'add': doc.strokes.push(a.st); break;
    case 'vertex': if (a.created) doc.strokes.push(a.st); a.st.pts.push(...a.pt); curPoly = a.st; break;
    case 'close': a.st.pts.push(...a.pt); a.st.closed = true; curPoly = null; break;
    case 'clear': doc.strokes = []; curPoly = null; break;
    case 'batch': { if (a.replaced) { const gone = new Set(a.replaced); doc.strokes = doc.strokes.filter((s) => !gone.has(s)); } doc.strokes.push(...a.strokes); break; }
    case 'ly': lyRestore(a.after); undoSt.push(a); afterLayerChange(); return;
  }
  undoSt.push(a); dirty = true;
  renderAll(); syncHistory(); syncPolyButtons();
}
function syncHistory() { if (kit) kit.syncHistory(); }
function clearDrawing() {
  stopReplay();
  if (!doc.strokes.length) { kit.toast('Nothing to clear'); return; }
  undoSt.push({ t: 'clear', prev: doc.strokes.slice() }); redoSt = [];
  doc.strokes = []; curPoly = null; preview = null; echoBreak = 0;
  renderAll(); syncHistory(); syncPolyButtons();
  kit.toast(photo ? 'Drawing cleared, photo kept (Undo brings it back)' : 'Cleared (Undo brings it back)');
}

// ───────────────────────── pointer input ─────────────────────────
const pointers = new Map();
let shiftDown = false;
let gesture = null, spaceDown = false, lastTap = { t: 0, x: 0, y: 0, used: false };
cv.addEventListener('contextmenu', (e) => e.preventDefault());
cv.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 1 && e.button !== 2) return;
  cv.setPointerCapture(e.pointerId);
  const [sx, sy] = toScreen(e);
  pointers.set(e.pointerId, { x: sx, y: sy });
  if (replaying) stopReplay();
  if (pointers.size === 2) {
    if (gesture && gesture.type === 'draw') {
      if (performance.now() - live.t0 < 250 && live.st.pts.length < 40) cancelStroke();
      else { pointers.delete(e.pointerId); return; }   // a second finger late in a stroke is ignored
    }
    preview = null;
    const [a, b] = [...pointers.values()];
    gesture = { type: 'pinch', d: Math.hypot(a.x - b.x, a.y - b.y) || 1, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
    requestDraw();
    return;
  }
  if (pointers.size > 2) return;
  if (kit.get('view3d') && (tool === 'pan' || e.button === 1 || e.button === 2 || spaceDown)) {   // 3D: these turn the view
    gesture = { type: 'orbit', x: sx, y: sy, yaw: kit.get('d3Yaw'), pitch: kit.get('d3Pitch'), roll: kit.get('d3Roll') }; return;
  }
  if (tool === 'pan' || e.button === 1 || e.button === 2 || spaceDown) {
    const now = performance.now();
    if (tool === 'pan' && e.pointerType !== 'mouse' && now - lastTap.t < 320 && Math.hypot(sx - lastTap.x, sy - lastTap.y) < 30 * dpr() && !lastTap.used) {
      lastTap.used = true; fitView(); gesture = null; return;
    }
    lastTap = { t: now, x: sx, y: sy, used: false };
    gesture = { type: 'pan', x: sx, y: sy };
    return;
  }
  const [nx, ny] = toArt(sx, sy);
  if (tool === 'pick') { pickColor(sx, sy); gesture = null; return; }
  if (polyMode()) { gesture = { type: 'poly' }; polyPreview(nx, ny); return; }
  gesture = { type: 'draw' };
  shiftDown = e.shiftKey;
  startStroke(nx, ny, e.pointerType === 'pen' ? e.pressure : 0.5);
});
cv.addEventListener('pointermove', (e) => {
  const [sx, sy] = toScreen(e);
  if (e.pointerType !== 'touch') showCursor(sx, sy, e.pointerType);
  const p = pointers.get(e.pointerId);
  if (!p) { if (polyMode() && curPoly && e.pointerType !== 'touch') polyPreview(...toArt(sx, sy)); return; }
  if (!gesture) { p.x = sx; p.y = sy; return; }
  if (gesture.type === 'pinch') {
    p.x = sx; p.y = sy;
    const [a, b] = [...pointers.values()];
    const d = Math.hypot(a.x - b.x, a.y - b.y) || 1, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, ang = Math.atan2(b.y - a.y, b.x - a.x);
    if (kit.get('view3d')) {   // 3D: two fingers turn and tilt (move), zoom (pinch) and roll (twist)
      orbitBy(kit.get('d3Yaw'), kit.get('d3Pitch'), (mx - gesture.mx) / cv.width, (my - gesture.my) / cv.height);
      kit.set('d3Zoom', clamp(kit.get('d3Zoom') * (d / gesture.d), 0.3, 3));
      if (gesture.ang != null) kit.set('d3Roll', wrap180(kit.get('d3Roll') - (wrap180(((ang - gesture.ang) * 180) / Math.PI))));
    } else { panBy(mx - gesture.mx, my - gesture.my); zoomAt(mx, my, d / gesture.d); }
    gesture.d = d; gesture.mx = mx; gesture.my = my; gesture.ang = ang;
    return;
  }
  if (gesture.type === 'pan') { panBy(sx - gesture.x, sy - gesture.y); gesture.x = sx; gesture.y = sy; p.x = sx; p.y = sy; return; }
  if (gesture.type === 'orbit') {   // 3D view: drag turns and tilts all the way round; with Shift, a sideways drag rolls
    if (e.shiftKey) kit.set('d3Roll', wrap180(gesture.roll + ((sx - gesture.x) / cv.width) * 200));
    else orbitBy(gesture.yaw, gesture.pitch, (sx - gesture.x) / cv.width, (sy - gesture.y) / cv.height);
    return;
  }
  p.x = sx; p.y = sy;
  if (gesture.type === 'poly') { polyPreview(...toArt(sx, sy)); return; }
  if (gesture.type === 'draw' && live) {
    const evs = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
    const list = evs.length ? evs : [e];
    for (const ev of list) {
      const [x, y] = toScreen(ev), [nx, ny] = toArt(x, y);
      moveStroke(nx, ny, ev.pointerType === 'pen' ? ev.pressure : 0.5, ev.timeStamp || performance.now());
    }
  }
});
function pointerEnd(e) {
  const p = pointers.get(e.pointerId);
  if (!p) return;
  pointers.delete(e.pointerId);
  if (!gesture) return;
  if (gesture.type === 'pinch') { if (pointers.size === 0) gesture = null; else gesture = { type: 'idle' }; return; }
  if (gesture.type === 'idle') { if (pointers.size === 0) gesture = null; return; }
  if (gesture.type === 'pan') { gesture = null; return; }
  if (gesture.type === 'orbit') { kit.commit(); gesture = null; return; }
  const [sx, sy] = toScreen(e), [nx, ny] = toArt(sx, sy);
  if (gesture.type === 'poly') {
    preview = null;
    if (e.type === 'pointercancel') requestDraw(); else appendVertex(nx, ny);
  } else if (gesture.type === 'draw') {
    if (e.type === 'pointercancel') endStroke(); else endStroke(nx, ny, e.pointerType === 'pen' ? e.pressure : 0.5, e.timeStamp || performance.now());
  }
  gesture = null;
}
cv.addEventListener('pointerup', pointerEnd);
cv.addEventListener('pointercancel', pointerEnd);
cv.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch') cursorEl.hidden = true; if (polyMode() && !gesture) { preview = null; requestDraw(); } });
cv.addEventListener('wheel', (e) => {
  e.preventDefault();
  const [sx, sy] = toScreen(e);
  if (kit.get('view3d')) { const dy3 = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY; kit.set('d3Zoom', clamp(kit.get('d3Zoom') * Math.exp(-dy3 * 0.0015), 0.3, 3)); return; }
  if (e.ctrlKey || e.metaKey || !e.shiftKey) {
    const dy = e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    zoomAt(sx, sy, Math.exp(-dy * (e.ctrlKey ? 0.01 : 0.0015)));
  } else panBy(-e.deltaY, -e.deltaX);
}, { passive: false });

function pickColor(sx, sy) {
  drawQueued = false; drawNow();
  const px = R.readScreen(Math.round(sx), Math.round(sy));
  const hex = rgbHex([px[0] / 255, px[1] / 255, px[2] / 255]);
  kit.set('color', hex);
  if (kit.get('cmode') !== 'solid') kit.set('cmode', 'solid');
  kit.commit();
  setTool('draw');
  kit.toast('Picked ' + hex);
}

// brush-size ring under a mouse or pen
let lastCursor = null;
function showCursor(sx, sy, type) {
  lastCursor = { sx, sy, type };
  updateCursor();
}
function updateCursor() {
  if (!lastCursor || !kit || tool === 'pan' || tool === 'pick' || (gesture && gesture.type !== 'draw' && gesture.type !== 'poly')) { cursorEl.hidden = true; return; }
  const d = dpr(), S = Math.min(doc.W, doc.H);
  const diam = Math.max(4, (kit.get('size') / 100) * S * view.z / d);
  cursorEl.hidden = false;
  cursorEl.classList.toggle('erase', tool === 'erase');
  cursorEl.style.width = cursorEl.style.height = diam + 'px';
  cursorEl.style.transform = `translate(${lastCursor.sx / d - diam / 2}px, ${lastCursor.sy / d - diam / 2}px)`;
}

// symmetry guides (DOM overlay, never exported)
// visible grid (page only, never exported): square lines, hex cells, triangle lattice, or polar rings and spokes
function drawGridOverlay() {
  const r = stage.getBoundingClientRect(), d = dpr();
  const W = Math.max(1, Math.round(r.width * d)), H = Math.max(1, Math.round(r.height * d));
  if (gridOv.width !== W || gridOv.height !== H) { gridOv.width = W; gridOv.height = H; }
  const g = gridOv.getContext('2d');
  g.clearRect(0, 0, W, H);
  if (!kit || !kit.get('grid') || !kit.get('gridShow')) return;
  const S = Math.min(doc.W, doc.H), z = view.z, c = (kit.get('gridSize') / 100) * S * z;
  const ox = view.ox, oy = view.oy, aw = doc.W * z, ah = doc.H * z, type = kit.get('gridType');
  if (c < 5) return;   // denser than this would just be a grey wash
  g.save();
  g.beginPath(); g.rect(ox, oy, aw, ah); g.clip();
  g.strokeStyle = 'rgba(255,255,255,0.17)'; g.lineWidth = Math.max(1, d * 0.8);
  g.beginPath();
  if (type === 'hex' || type === 'hexflat') {
    const fl = type === 'hexflat', AW = fl ? ah : aw, AH = fl ? aw : ah;   // flat top: the same lattice with x and y swapped
    const h = (c * Math.sqrt(3)) / 2, R = c / Math.sqrt(3);
    for (let j = -1; j <= AH / h + 1; j++) {
      for (let q = Math.floor(-j / 2) - 1; q <= AW / c - j / 2 + 1; q++) {
        const u = c * (q + j / 2), v = h * j, sx = ox + (fl ? v : u), sy = oy + (fl ? u : v);
        for (let k = 0; k <= 6; k++) {
          const a = (fl ? 0 : Math.PI / 6) + (k * Math.PI) / 3, px = sx + Math.cos(a) * R, py = sy + Math.sin(a) * R;
          if (k) g.lineTo(px, py); else g.moveTo(px, py);
        }
      }
    }
  } else if (type === 'tri') {
    const h = (c * Math.sqrt(3)) / 2, L = (aw + ah) * 2;
    for (let j = 0; j <= ah / h + 1; j++) { g.moveTo(ox, oy + j * h); g.lineTo(ox + aw, oy + j * h); }
    const nMax = Math.ceil(aw / c + ah / h) + 2;
    for (let n = -nMax; n <= nMax; n++) {
      const x0 = ox + c / 2 + n * c;
      g.moveTo(x0, oy); g.lineTo(x0 - 0.5 * L, oy + 0.866 * L);
      g.moveTo(x0, oy); g.lineTo(x0 + 0.5 * L, oy + 0.866 * L);
      g.moveTo(x0, oy); g.lineTo(x0 + 0.5 * L, oy - 0.866 * L);
      g.moveTo(x0, oy); g.lineTo(x0 - 0.5 * L, oy - 0.866 * L);
    }
  } else if (type === 'polar') {
    const cx = ox + kit.get('symCx') * aw, cy = oy + kit.get('symCy') * ah, maxR = Math.hypot(aw, ah);
    const N = Math.max(3, Math.round(kit.get('gridSpokes'))), st = (Math.PI * 2) / N;
    for (let i = 0; (i + 0.5) * c < maxR; i++) { g.moveTo(cx + (i + 0.5) * c, cy); g.arc(cx, cy, (i + 0.5) * c, 0, Math.PI * 2); }
    for (let k = 0; k < N; k++) {
      const a = (k + 0.5) * st;
      g.moveTo(cx + Math.cos(a) * 0.5 * c, cy + Math.sin(a) * 0.5 * c); g.lineTo(cx + Math.cos(a) * maxR, cy + Math.sin(a) * maxR);
    }
  } else {
    for (let x = ox; x <= ox + aw + 0.5; x += c) { g.moveTo(x, oy); g.lineTo(x, oy + ah); }
    for (let y = oy; y <= oy + ah + 0.5; y += c) { g.moveTo(ox, y); g.lineTo(ox + aw, y); }
  }
  g.stroke();
  g.restore();
}
function updateGuides() {
  if (!kit) return;
  updateSymGuides();
  if (spiroShow && !kit.get('view3d')) guides.insertAdjacentHTML('beforeend', spiroPreviewSVG());
}
function updateSymGuides() {
  drawGridOverlay();
  const sym = kit.get('sym');
  if (sym === 'none' || !kit.get('symGuide')) { guides.innerHTML = ''; return; }
  const d = dpr(), z = view.z / d, ox = view.ox / d, oy = view.oy / d;
  const cx = ox + kit.get('symCx') * doc.W * z, cy = oy + kit.get('symCy') * doc.H * z;
  if (sym === 'wallpaper') {   // the lattice cells
    const e = env(), W = wallpaperLattice(kit.values, e.ax, e.ay), k = e.S * z;
    const ax = W.a[0] * k, bx = W.b[0] * k, by = W.b[1] * k, ls = [];
    const x0 = ox, y0 = oy, x1 = ox + doc.W * z, y1 = oy + doc.H * z, span = (x1 - x0) + (y1 - y0);
    const nj = Math.ceil(span / by) + 2, ni = Math.ceil(span / ax) + 2;
    if (nj * ni < 4000) {
      for (let j = -nj; j <= nj; j++) { const px = cx + j * bx, py = cy + j * by; ls.push([px - span * 2, py, px + span * 2, py]); }
      for (let i = -ni; i <= ni; i++) { const px = cx + i * ax; ls.push([px - (by ? bx / by : 0) * span * 2, cy - span * 2, px + (by ? bx / by : 0) * span * 2, cy + span * 2]); }
    }
    guides.innerHTML = `<defs><clipPath id="kmclip"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/></clipPath></defs><g clip-path="url(#kmclip)">` +
      ls.map((l) => `<line x1="${l[0]}" y1="${l[1]}" x2="${l[2]}" y2="${l[3]}"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="4"/></g>`;
    return;
  }
  const L = Math.hypot(doc.W, doc.H) * z;
  const lines = [];
  const ray = (a, both) => lines.push([cx - (both ? Math.cos(a) * L : 0), cy - (both ? Math.sin(a) * L : 0), cx + Math.cos(a) * L, cy + Math.sin(a) * L]);
  if (sym === 'mirrorX') ray(Math.PI / 2, true);
  else if (sym === 'mirrorY') ray(0, true);
  else if (sym === 'quad') { ray(0, true); ray(Math.PI / 2, true); }
  else { const n = kit.get('symN') * (sym === 'kaleido' ? 2 : 1); for (let k = 0; k < n; k++) ray(-Math.PI / 2 + (Math.PI * 2 * k) / n, false); }
  const x0 = ox, y0 = oy, x1 = ox + doc.W * z, y1 = oy + doc.H * z;
  guides.innerHTML = `<defs><clipPath id="kmclip"><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}"/></clipPath></defs><g clip-path="url(#kmclip)">` +
    lines.map((l) => `<line x1="${l[0]}" y1="${l[1]}" x2="${l[2]}" y2="${l[3]}"/>`).join('') + `<circle cx="${cx}" cy="${cy}" r="4"/></g>`;
}

// ───────────────────────── tools (top bar) ─────────────────────────
const SVG = (d) => `<svg class="sk-i" viewBox="0 0 16 16" aria-hidden="true">${d}</svg>`;
const TOOL_DEFS = [
  ['draw', 'Draw', 'Draw (D)', SnickerKit.icon('brush')],
  ['erase', 'Erase', 'Erase with the current brush (X)', SVG('<path d="M9.5 2.5l4 4-6.5 6.5H3.5l-1.5-1.5z"/><path d="M6 6l4 4M7 13h7"/>')],
  ['pick', 'Pick', 'Pick a color from the canvas (I)', SVG('<path d="M10.5 2.2l3.3 3.3-1.6 1.6-3.3-3.3z"/><path d="M9.4 5.6L3.5 11.5 3 13l1.5-.5 5.9-5.9"/>')],
  ['pan', 'Pan', 'Pan and zoom (H, or hold Space)', SVG('<path d="M5 8V3.6a1 1 0 012 0V7M7 7V2.6a1 1 0 012 0V7M9 7V3.4a1 1 0 012 0V8.5M11 8V5.6a1 1 0 012 0v4.2c0 2.6-1.8 4.2-4.2 4.2H8c-1.6 0-2.6-.8-3.4-2L2.8 9a1 1 0 011.6-1.2L5 8.6"/>')]
];
const toolBtns = {};
function setTool(t) {
  if (live) endStroke();
  tool = t;
  for (const k in toolBtns) toolBtns[k].classList.toggle('on', k === t);
  if (t === 'pan' || t === 'pick') { preview = null; requestDraw(); }
  cv.dataset.tool = t;
  updateCursor();
}
let polyClose, polyNew, gridBtn, guideBtn;
const GUIDE_LABEL = { free: 'Free', line: 'Line', circle: 'Arc' };
function cycleGuide() {
  const order = ['free', 'line', 'circle'], v = kit.get('guide');
  kit.set('guide', order[(order.indexOf(v) + 1) % 3]); kit.commit();
  kit.toast('Guide: ' + { free: 'free drawing', line: 'straight lines', circle: 'circles and arcs (drag from the centre)' }[kit.get('guide')]);
}
function syncTopToggles() {
  if (!gridBtn) return;
  gridBtn.classList.toggle('on', !!kit.get('grid'));
  const g = kit.get('guide');
  guideBtn.innerHTML = SnickerKit.icon(g === 'circle' ? 'curve' : g === 'line' ? 'swap' : 'brush') + '<span>' + GUIDE_LABEL[g] + '</span>';
  guideBtn.classList.toggle('on', g !== 'free');
}
function syncPolyButtons() {
  if (!polyClose) return;
  const path = kit.get('path'), on = path === 'poly', echo = path === 'echo';
  polyClose.hidden = !on;
  polyNew.hidden = !(on || echo);
  polyClose.disabled = !(curPoly && curPoly.pts.length >= 8);
  polyNew.disabled = on ? !curPoly : !echoAnchor();
}

// ───────────────────────── photo + files ─────────────────────────
let colorBefore = 'swatch';   // where the colors came from before the photo
async function loadPhoto(blob) {
  try {
    const img = await decodeImage(blob);
    const p = new Photo(img, R.maxSize);
    if (img.close) img.close();
    const first = !photo, keep = kit.get('keepOnPhoto');
    if (!keep && doc.strokes.length) { undoSt.push({ t: 'clear', prev: doc.strokes.slice() }); redoSt = []; doc.strokes = []; curPoly = null; }
    photo = p;
    R.setPhoto(p.gpu);
    if (kit.get('canvasShape') !== 'photo') { loading = true; kit.set('canvasShape', 'photo'); loading = false; }
    rebuildCanvas();
    hideHint(); syncHistory();
    if (!shows('photoA') && !kit.get('photoA')) setMany({ photoA: 0.6 });   // the one before was hidden
    if (first && !shows('cmode')) {   // Simple: the strokes take the photo's colors; Colors offers all the others
      colorBefore = kit.values.cmode; setMany({ cmode: 'photo', sample: 'area' });
      kit.toast('Draw over it: your strokes take the photo’s colors');
    } else kit.toast('Photo loaded: ' + p.w + ' × ' + p.h);
  } catch (e) {
    kit.toast('Could not open that image: ' + e.message);
  }
}
function removePhoto() {
  if (!photo) return;
  photo = null; R.clearPhoto();
  if (kit.get('cmode') === 'photo') { kit.set('cmode', colorBefore === 'photo' ? 'swatch' : colorBefore); kit.commit(); }
  if (kit.get('canvasShape') === 'photo') rebuildCanvas(); else renderAll();
}
let fileKind = 'any';
function openFile(kind) {
  fileKind = kind || 'any';
  fileIn.accept = kind === 'image' ? 'image/*' : kind === 'drawing' ? '.json,application/json' : 'image/*,.json,application/json';
  fileIn.value = '';
  fileIn.click();
}
fileIn.addEventListener('change', () => { const f = fileIn.files[0]; if (f) openAny(f); });
async function openAny(f) {
  if (/json/i.test(f.type) || /\.json$/i.test(f.name)) {
    try {
      const j = JSON.parse(await f.text());
      if (j && j.app === APP && j.kind === 'brushes') importMyBrushes(j);
      else if (j && j.values && !Array.isArray(j.strokes)) loadPresetFile(j);   // a preset (settings only), e.g. Export's "Also save the preset"
      else await loadDrawing(j);
    } catch (e) { kit.toast('Not a Kosmema drawing or brushes file: ' + e.message); }
  } else if (/^image\//.test(f.type) || /\.(png|jpe?g|webp|gif|bmp|avif|heic)$/i.test(f.name)) loadPhoto(f);
  else kit.toast('Drop an image or a Kosmema drawing (.json)');
}
document.addEventListener('dragover', (e) => { e.preventDefault(); });
document.addEventListener('drop', (e) => {
  e.preventDefault();
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (f) openAny(f);
});
document.addEventListener('paste', (e) => {
  const items = e.clipboardData ? [...e.clipboardData.items] : [];
  const it = items.find((i) => i.type.startsWith('image/'));
  if (it) { e.preventDefault(); loadPhoto(it.getAsFile()); }
});

function download(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
// a preset file holds settings only: apply them (photo color needs a photo, so it falls back to swatches)
function loadPresetFile(j) {
  const v = Object.assign({}, j.values);
  if (v.cmode === 'photo' && !photo) v.cmode = 'swatch';
  if (v.canvasShape === 'photo' && !photo) delete v.canvasShape;
  kit.setAll(v); kit.commit();
  kit.toast('Preset loaded (settings only: this file has no drawing in it)');
}
function saveDrawing() {
  if (!doc.strokes.length) { kit.toast('Nothing drawn yet'); return; }
  const data = {
    app: APP, kind: 'drawing', version: VERSION,
    canvas: { shape: kit.get('canvasShape'), res: kit.get('canvasRes'), bg: kit.get('bg'), photoA: kit.get('photoA'), photoExp: kit.get('photoExp') },
    strokes: doc.strokes.map((s) => Object.assign({ tool: s.tool, s: s.s, seed: s.seed, pts: s.pts, poly: !!s.poly, closed: !!s.closed },
      s.origin ? { origin: s.origin } : {}, s.ci != null ? { ci: s.ci } : {}, (s.layer || 1) !== 1 ? { layer: s.layer } : {}, s.plane ? { plane: s.plane } : {})),
    layers: doc.layers,
    photo: photo ? photo.dataURL() : null
  };
  download(new Blob([JSON.stringify(data)], { type: 'application/json' }), APP + ' drawing.json');
  dirty = false;
  kit.toast('Drawing saved (' + doc.strokes.length + ' strokes)');
}
async function loadDrawing(j) {
  if (!j || j.app !== APP || !Array.isArray(j.strokes)) throw new Error('missing strokes');
  stopReplay();
  const strokes = j.strokes.filter((s) => s && s.s && Array.isArray(s.pts) && s.pts.length >= 4).map((s) => ({
    tool: s.tool === 'erase' ? 'erase' : 'draw', s: Object.assign({}, BRUSH_DEFAULTS, s.s), seed: s.seed >>> 0, pts: s.pts.map(Number), poly: !!s.poly, closed: !!s.closed,
    origin: Array.isArray(s.origin) && s.origin.length === 2 ? s.origin.map(Number) : undefined, ci: s.ci != null ? s.ci | 0 : undefined,
    layer: Math.min(8, Math.max(1, s.layer | 0 || 1)),
    plane: s.plane && isFinite(s.plane.yaw) ? Object.assign({ yaw: +s.plane.yaw, pitch: +s.plane.pitch || 0, z: +s.plane.z || 0 }, s.plane.roll ? { roll: +s.plane.roll } : {}) : undefined
  }));
  photo = null; R.clearPhoto();
  if (j.photo) {
    const blob = await (await fetch(j.photo)).blob();
    const img = await decodeImage(blob);
    photo = new Photo(img, R.maxSize); R.setPhoto(photo.gpu);
  }
  const c = j.canvas || {};
  loading = true;
  for (const k of ['bg', 'photoA', 'photoExp', 'canvasRes']) if (c[k] != null) kit.set(k, c[k]);
  if (c.shape) kit.set('canvasShape', c.shape);
  loading = false;
  undoSt.push({ t: 'clear', prev: doc.strokes.slice() }); redoSt = [];
  doc.strokes = strokes; curPoly = null; echoBreak = strokes.length;
  doc.layers = j.layers && typeof j.layers === 'object' ? j.layers : {};
  loadLayerFields();
  rebuildCanvas(); syncHistory(); hideHint();
  dirty = false;
  kit.toast('Opened drawing: ' + strokes.length + ' strokes');
}
window.addEventListener('beforeunload', (e) => { if (dirty && doc.strokes.length) { e.preventDefault(); e.returnValue = ''; } });

// ───────────────────────── export ─────────────────────────
function drawAllInto(target) {
  const e = env(target.w, target.h);
  if (livingRaf) R.setAnim(livingParams((clockNow() - livingT0) / 1000));   // export the frame on screen
  drawLayers2D(target, e, (st) => new StrokeGen(st, e).all());
  R.setAnim(null);
}

// ───────────────────────── living animation ─────────────────────────
// Every shape keeps turning and pulsing round its own centre and colors shimmer, done in the vertex shader.
// Each frame the art layer is redrawn from the strokes, whose stamps are generated and packed into GPU buffers once.
// Speed and spin snap to whole cycles of the Loop length, so a recorded loop joins up seamlessly.
var livingRaf = 0, livingT0 = 0, livingN = 0;
const liveCache = new Map();
function livingParams(t) {
  const L = kit.get('liveLoop');
  const speed = Math.max(1, Math.round(kit.get('liveSpeed') * L)) / L;
  let spin = kit.get('liveSpin');
  if (spin) spin = ((Math.round((spin * L) / 360) || Math.sign(spin)) * 360) / L;
  return { t: t % L, spin: (spin * Math.PI) / 180, pulse: kit.get('livePulse'), speed,
    twinkle: kit.get('liveTwinkle'), hue: (kit.get('liveHue') * Math.PI) / 180, vary: kit.get('liveVary') };
}
function keptStamps(st, e) {
  const key = e.S + ':' + doc.W + 'x' + doc.H;
  let c = liveCache.get(st);
  if (!c || c.key !== key) {
    if (c) R.freePack(c.stamps);
    const stamps = new StrokeGen(st, e).all();
    stamps._keep = true;
    c = { key, stamps };
    liveCache.set(st, c);
  }
  return c.stamps;
}
function renderLiving(t) {
  const e = env();
  if (kit.get('view3d')) return;   // the 3D view draws each layer itself
  R.setAnim(livingParams(t));
  R.clear(R.art);
  drawLayers2D(null, e, (st) => (st.live ? new StrokeGen(st, e).all() : keptStamps(st, e)));   // the stroke being drawn is still changing
  R.setAnim(null);
  if (++livingN % 120 === 0) {   // let go of strokes that were undone or cleared
    const keep = new Set(doc.strokes);
    for (const [st, c] of liveCache) if (!keep.has(st)) { R.freePack(c.stamps); liveCache.delete(st); }
  }
}
function livingTick(now) {
  livingRaf = 0;
  if (!kit.get('living') || R.lost) return;
  livingRaf = requestAnimationFrame(livingTick);
  if (!replaying) renderLiving((now - livingT0) / 1000);
  drawQueued = false; drawNow();
}
function startLiving() {
  if (livingRaf) return;
  flushGrowing();
  livingT0 = performance.now();
  livingRaf = requestAnimationFrame(livingTick);
}
function stopLiving() {
  if (livingRaf) cancelAnimationFrame(livingRaf);
  livingRaf = 0;
  for (const c of liveCache.values()) R.freePack(c.stamps);
  liveCache.clear();
  R.setAnim(null);
  renderAll();
}
async function recordLoop() {
  if (!doc.strokes.length) { kit.toast('Draw something first'); return; }
  if (rec.active) await stopRec();
  if (!kit.get('living')) { kit.set('living', true); kit.commit(); }
  startLiving();
  const L = kit.get('liveLoop');
  if (canOffline()) {   // every frame of the loop rendered exactly, then encoded: smooth at any size
    if (!(await startRec(true))) return;
    if (livingRaf) cancelAnimationFrame(livingRaf);
    livingRaf = 1;   // still "living" for the drawing code, but the animation frame loop is paused while rendering
    kit.toast('Rendering one ' + L + ' s loop at ' + kit.get('recFps') + ' fps…');
    const n = Math.round(L * +kit.get('recFps'));
    livingT0 = 0;
    await renderFrames(0, n, (i, t) => { renderLiving(t / 1000); });
    await stopRec();
    livingRaf = 0;
    if (kit.get('living')) startLiving();
    return;
  }
  if (!(await startRec())) return;
  livingT0 = performance.now();
  liveRec = true;   // the living loop captures a frame each time it draws
  setTimeout(() => { if (rec.active) stopRec(); }, L * 1000);
  kit.toast('Recording one ' + L + ' s loop');
}
async function renderBlob(w, h, mime, q) {
  let px;
  if (kit.get('view3d')) {   // export what the 3D view shows
    const t = R.makeTarget(w, h);
    try { draw3D(t, w, h, true); px = R.read(t); } finally { R.freeTarget(t); }
  } else px = R.renderPixels(w, h, drawAllInto, compositeOpts(true));
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), w, h), 0, 0);
  const blob = await new Promise((res) => c.toBlob(res, mime, q));
  requestDraw();
  return blob;
}

// ───────────────────────── layers + 3D view ─────────────────────────
// Each stroke sits on a layer (1 back … 8 front). In 2D the layers stack in order; in the 3D view each layer is a
// plane, spaced by Layer gap, and can have copies of itself repeated behind it (spacing, scale, twist, fade).
const LY_KEYS = ['lyShow', 'lyOpacity', 'lyBlend', 'lyRepeat', 'lyDepth', 'lyScale', 'lyTwist', 'lyFade'];
const LY_DEF = { lyShow: true, lyOpacity: 1, lyBlend: 'normal', lyRepeat: 0, lyDepth: 0.06, lyScale: 1, lyTwist: 0, lyFade: 0.15 };
const LAYER_MODE = Object.assign({ normal: 0, screen: 17, add: 18 }, SHADER_BLENDS);
const layerApart = (L) => L.lyOpacity < 1 || (L.lyBlend || 'normal') !== 'normal';   // drawn on its own, then mixed in
function layerOf(st) { return st.layer || 1; }
function lyOf(n) { return Object.assign({}, LY_DEF, doc.layers[n] || {}); }
function orderedStrokes() {
  return doc.strokes.map((st, i) => [st, i]).filter((a) => lyOf(layerOf(a[0])).lyShow)
    .sort((a, b) => layerOf(a[0]) - layerOf(b[0]) || a[1] - b[1]).map((a) => a[0]);
}
var lySync = false;
function loadLayerFields() {   // show the chosen layer's settings
  lySync = true;
  const L = lyOf(+kit.get('layer') || 1);
  for (const k of LY_KEYS) kit.set(k, L[k]);
  lySync = false;
}
const L3 = { tex: new Map(), sig: new Map(), all: true };
function layerSize() {
  const k = Math.min(1, 2048 / Math.max(R.art.w, R.art.h));
  return [Math.max(2, Math.round(R.art.w * k)), Math.max(2, Math.round(R.art.h * k))];
}
function layersIn3D() {   // visible layers, plus the one being drawn on (so it has a plane even while empty)
  const set = new Set(doc.strokes.map(layerOf));
  set.add(+kit.get('layer') || 1);
  return [...set].filter((n) => lyOf(n).lyShow).sort((a, b) => a - b);
}
function refreshLayers(used) {   // (re)draw a layer texture when its strokes changed
  const groups = new Map();
  for (const n of used) groups.set(n, []);
  for (const st of doc.strokes) { const g = groups.get(layerOf(st)); if (g && !is3D(st) && !st.plane) g.push(st); }   // 3D strokes are drawn in perspective instead
  for (const [n, t] of L3.tex) if (!groups.has(n)) { R.freeTarget(t); L3.tex.delete(n); L3.sig.delete(n); }
  const [w, h] = layerSize();
  for (const n of used) {
    const list = groups.get(n);
    let sig = list.length + ':';
    for (const st of list) sig += st.pts.length + ',' + st.seed + ';';
    let t = L3.tex.get(n);
    if (!t || t.w !== w || t.h !== h) { if (t) R.freeTarget(t); t = R.makeTarget(w, h); L3.tex.set(n, t); L3.sig.delete(n); }
    if (L3.all || livingRaf || L3.sig.get(n) !== sig) {
      R.clear(t);
      const e = env(w, h);
      if (livingRaf) R.setAnim(livingParams((clockNow() - livingT0) / 1000));
      for (const st of list) R.drawStamps(livingRaf && !st.live ? keptStamps(st, e) : new StrokeGen(st, e).all(), e.S, blendOf(st), t, lensOf(st));
      R.setAnim(null);
      L3.sig.set(n, sig);
    }
  }
  L3.all = false;
}
function wrap180(a) { return ((((a + 180) % 360) + 360) % 360) - 180; }
function rotZ(deg) { const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a); return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]); }
// 3D view: turn and tilt by a drag (dx, dy as fractions of the view). Past straight up or down the turn runs the other way, so a drag still follows the hand.
function orbitBy(yaw0, pitch0, dx, dy) {
  const flip = Math.abs(wrap180(pitch0)) > 90 ? -1 : 1;
  kit.set('d3Yaw', wrap180(yaw0 + dx * 200 * flip));
  kit.set('d3Pitch', wrap180(pitch0 + dy * 200));
}
function mat4mul(a, b) {   // column-major 4×4: a·b
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
    let v = 0;
    for (let k = 0; k < 4; k++) v += a[k * 4 + r] * b[c * 4 + k];
    o[c * 4 + r] = v;
  }
  return o;
}
// the camera and the planes for a w × h view (flip: render target rows run top-down)
function cam3d(w, h, flip) {
  const used = layersIn3D(), aw = R.art.w, ah = R.art.h;
  const D = Math.PI / 180, t = clockNow() / 1000;
  const yaw = (kit.get('d3Yaw') + kit.get('d3Sway') * Math.sin(t * 2 * Math.PI * kit.get('d3SwaySpeed'))) * D, pitch = kit.get('d3Pitch') * D;
  const hx = aw / Math.max(aw, ah), hy = ah / Math.max(aw, ah), asp = w / h;
  const f = 1 / Math.tan((kit.get('d3Fov') * D) / 2), dist = (f * Math.max(hy, hx / asp) * 1.08) / kit.get('d3Zoom');
  const near = 0.02, far = dist + 60;
  const P = new Float32Array([f / asp, 0, 0, 0, 0, flip ? -f : f, 0, 0, 0, 0, (far + near) / (near - far), -1, 0, 0, (2 * far * near) / (near - far), 0]);
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const Ry = new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]);
  const Rx = new Float32Array([1, 0, 0, 0, 0, cp, sp, 0, 0, -sp, cp, 0, 0, 0, 0, 1]);
  const T = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -dist, 1]);
  const Rz = rotZ(kit.get('d3Roll'));
  const gap = kit.get('d3Gap'), planes = [], layerZ = new Map();
  used.forEach((n, i) => {
    const L = lyOf(n), z0 = -(used.length - 1 - i) * gap;
    layerZ.set(n, z0);
    for (let k = Math.round(L.lyRepeat); k >= 0; k--) {
      planes.push({ n, k, z: z0 - k * L.lyDepth, scale: Math.pow(L.lyScale, k), rot: k * L.lyTwist * D, a: Math.pow(1 - L.lyFade, k) * L.lyOpacity });
    }
  });
  let z0 = Infinity, z1 = -Infinity;
  for (const q of planes) { z0 = Math.min(z0, q.z); z1 = Math.max(z1, q.z); }
  const mid = planes.length ? (z0 + z1) / 2 : 0, fogK = kit.get('d3Fog');
  for (const q of planes) { q.fog = z1 > z0 ? (fogK * (z1 - q.z)) / (z1 - z0) : 0; q.z -= mid; }
  for (const [n, z] of layerZ) layerZ.set(n, z - mid);
  planes.sort((a, b) => a.z - b.z);   // (draw3D re-sorts everything by distance from the camera, so any angle works)
  return { used, planes, layerZ, hx, hy, mvp: mat4mul(P, mat4mul(T, mat4mul(Rz, mat4mul(Rx, Ry)))) };
}
function draw3D(target, w, h, forExport) {
  const o = compositeOpts(forExport), aw = R.art.w, ah = R.art.h, zf = Math.max(w / aw, h / ah);
  o.artOn = false; o.off = [(w - aw * zf) / 2, (h - ah * zf) / 2, zf];   // paper (and photo) fill the frame
  R.composite(target, w, h, o);
  const C = cam3d(w, h, !!target);
  refreshLayers(C.used);
  const po = { mvp: C.mvp, half: [C.hx, C.hy], fog: hexRgb(kit.get('bg')) }, m = C.mvp;
  // everything far to near by distance from the camera: layer sheets (with their 3D strokes) and strokes drawn facing the view
  const items = C.planes.map((q) => ({ w: m[11] * q.z + m[15], q }));
  const qOf = new Map(C.planes.map((q) => [q.n + ':' + q.k, q]));
  for (const st of doc.strokes) {
    const n = layerOf(st), L = lyOf(n);
    if (!st.plane || !L.lyShow) continue;
    const M0 = planeModel(st.plane);
    for (let k = Math.round(L.lyRepeat); k >= 0; k--) {   // its repeats stack up behind it, along its own facing
      const M = k ? mat4mul(M0, repeatModel(-k * L.lyDepth, Math.pow(L.lyScale, k), k * L.lyTwist)) : M0, c = M.slice(12, 15);
      const q = qOf.get(n + ':' + k);
      items.push({ w: m[3] * c[0] + m[7] * c[1] + m[11] * c[2] + m[15] - 1e-4, st, M, a: Math.pow(1 - L.lyFade, k) * L.lyOpacity, fog: q ? q.fog : 0 });
    }
  }
  items.sort((a, b) => b.w - a.w);
  for (const it of items) {
    if (it.q) {
      const q = it.q;
      if (L3.tex.has(q.n)) R.drawPlanes(target, w, h, [Object.assign(q, { tex: L3.tex.get(q.n).tex })], po);
      draw3DStrokes(q, C, target, w, h, po.fog);
    } else drawFacingStroke(it.st, it.M, C, target, w, h, it.a, [po.fog[0], po.fog[1], po.fog[2], it.fog]);
  }
  if (!target) planeOutline(C);
}
// a sheet facing the view as it is now, at the depth of the layer being drawn on
function facingPlane() {
  const C = cam3d(cv.width, cv.height, false);
  return { yaw: kit.get('d3Yaw'), pitch: kit.get('d3Pitch'), roll: kit.get('d3Roll'), z: C.layerZ.get(+kit.get('layer') || 1) || 0 };
}
// one repeat of a sheet: pushed back by dz, scaled and turned in its own plane (matches the layer planes)
function repeatModel(dz, sc, turnDeg) {
  const a = (turnDeg * Math.PI) / 180, c = Math.cos(a) * sc, s = Math.sin(a) * sc;
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, sc, 0, 0, 0, dz, 1]);
}
function planeModel(pl) {   // Ry(-yaw)·Rx(-pitch)·Rz(-roll)·T(0, 0, z): the sheet turned to face a camera at (yaw, pitch, roll)
  const D = Math.PI / 180, y = -pl.yaw * D, p = -pl.pitch * D;
  const cy = Math.cos(y), sy = Math.sin(y), cp = Math.cos(p), sp = Math.sin(p);
  const Ry = new Float32Array([cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1]);
  const Rx = new Float32Array([1, 0, 0, 0, 0, cp, sp, 0, 0, -sp, cp, 0, 0, 0, 0, 1]);
  const T = new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, pl.z || 0, 1]);
  return mat4mul(Ry, mat4mul(Rx, mat4mul(rotZ(-(pl.roll || 0)), T)));   // undoes the camera's roll too, so the sheet sits square to the screen
}
function drawFacingStroke(st, M, C, target, w, h, alpha = 1, fog = null) {
  const e = env();
  let c = d3Cache.get(st);
  if (st.live || !c || c.S !== e.S || c.n !== st.pts.length) { c = { S: e.S, n: st.pts.length, stamps: new StrokeGen(st, e).all() }; if (!st.live) d3Cache.set(st, c); }
  const mm = mat4mul(C.mvp, M), aw = R.art.w, ah = R.art.h, wpp = (2 * C.hx) / aw, S = e.S;
  let list = c.stamps;
  if (is3D(st)) {   // stamps with height: far to near
    const depth = (q) => {
      const x = q.k === 1 ? (q.x + q.x2) / 2 : q.x, y = q.k === 1 ? (q.y + q.y2) / 2 : q.y;
      const X = ((x * S) / aw * 2 - 1) * C.hx, Y = (1 - ((y * S) / ah) * 2) * C.hy, Z = (q.z || 0) * S * wpp;
      return mm[3] * X + mm[7] * Y + mm[11] * Z + mm[15];
    };
    list = list.map((q, i) => [depth(q), i, q]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((a) => a[2]);
  }
  if (livingRaf) R.setAnim(livingParams((clockNow() - livingT0) / 1000));
  R.drawStamps3D(list, S, blendOf(st), target, w, h, { mvp: mm, hx: C.hx, hy: C.hy, z: 0, wpp, a: alpha, fog }, lensOf(st), [aw, ah]);
  R.setAnim(null);
}
// strokes with Depth: their stamps placed in perspective on the layer's plane, sorted far to near
function is3D(st) { const s = st.s; return (s.depthMode && s.depthMode !== 'flat') || s.depthSlices > 1 || !!s.upright; }
const d3Cache = new Map();
function draw3DStrokes(q, C, target, w, h, fogRgb) {   // q: one layer sheet or one of its repeats
  const n = q.n, list = doc.strokes.filter((st) => layerOf(st) === n && is3D(st) && !st.plane);
  if (!list.length) return;
  const e = env(), all = [];
  for (const st of list) {
    let c = d3Cache.get(st);
    if (st.live || !c || c.S !== e.S || c.n !== st.pts.length) { c = { S: e.S, n: st.pts.length, stamps: new StrokeGen(st, e).all() }; if (!st.live) d3Cache.set(st, c); }
    for (const x of c.stamps) all.push(x);
  }
  const m = mat4mul(C.mvp, repeatModel(q.z, q.scale, q.rot * 180 / Math.PI)), aw = R.art.w, ah = R.art.h, z0 = 0, wpp = (2 * C.hx) / aw, S = e.S;
  const depth = (st) => {
    const x = st.k === 1 ? (st.x + st.x2) / 2 : st.x, y = st.k === 1 ? (st.y + st.y2) / 2 : st.y;
    const X = ((x * S) / aw * 2 - 1) * C.hx, Y = (1 - ((y * S) / ah) * 2) * C.hy, Z = z0 + (st.z || 0) * S * wpp;
    return m[3] * X + m[7] * Y + m[11] * Z + m[15];
  };
  const keyed = all.map((st, i) => [depth(st), i, st]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).map((a) => a[2]);
  if (livingRaf) R.setAnim(livingParams((clockNow() - livingT0) / 1000));
  R.drawStamps3D(keyed, S, 'normal', target, w, h, { mvp: m, hx: C.hx, hy: C.hy, z: z0, wpp, a: q.a, fog: [fogRgb[0], fogRgb[1], fogRgb[2], q.fog] }, null, [aw, ah]);
  R.setAnim(null);
  if (d3Cache.size > doc.strokes.length + 50) { const keep = new Set(doc.strokes); for (const k of d3Cache.keys()) if (!keep.has(k)) d3Cache.delete(k); }
}
// the plane of the layer being drawn on, as a homography: (u, v, 1) in [-1, 1]² → clip (x, y, w)
function drawPlaneNow() {   // the sheet new strokes land on: the stroke in progress, a sheet facing the view, or the layer
  if (live && live.st.plane) return live.st.plane;
  if (kit.get('d3Face')) return { yaw: kit.get('d3Yaw'), pitch: kit.get('d3Pitch'), roll: kit.get('d3Roll'), z: null };
  return null;
}
function layerH(C) {
  const pl = drawPlaneNow(), lz = C.layerZ.get(+kit.get('layer') || 1) || 0;
  const m = pl ? mat4mul(C.mvp, planeModel({ yaw: pl.yaw, pitch: pl.pitch, roll: pl.roll, z: pl.z == null ? lz : pl.z })) : C.mvp, z = pl ? 0 : lz;
  const col = (x, y, zz, ww) => [0, 1, 3].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * zz + m[12 + r] * ww);
  return [col(C.hx, 0, 0, 0), col(0, C.hy, 0, 0), col(0, 0, z, 1)];   // columns
}
// 3D view: the screen point on the layer being drawn on, in canvas units (0..1) — so you can draw in 3D
function toArt3D(sx, sy) {
  const C = cam3d(cv.width, cv.height, false), H = layerH(C);
  const X = (2 * sx) / cv.width - 1, Y = 1 - (2 * sy) / cv.height;
  // solve u·H0 + v·H1 + H2 ∝ (X, Y, 1)
  const a = [H[0][0] - X * H[0][2], H[1][0] - X * H[1][2], X * H[2][2] - H[2][0]];
  const b = [H[0][1] - Y * H[0][2], H[1][1] - Y * H[1][2], Y * H[2][2] - H[2][1]];
  const det = a[0] * b[1] - a[1] * b[0];
  if (Math.abs(det) < 1e-9) return [0.5, 0.5];
  const u = (a[2] * b[1] - a[1] * b[2]) / det, v = (a[0] * b[2] - a[2] * b[0]) / det;
  return [(u + 1) / 2, (1 - v) / 2];
}
const plane3d = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
plane3d.setAttribute('class', 'km-plane3d'); plane3d.setAttribute('aria-hidden', 'true');
document.getElementById('stage').appendChild(plane3d);
function planeOutline(C) {   // a dashed frame round the layer you draw on
  const H = layerH(C), d = dpr(), pts = [];
  for (const [u, v] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    const x = u * H[0][0] + v * H[1][0] + H[2][0], y = u * H[0][1] + v * H[1][1] + H[2][1], w = u * H[0][2] + v * H[1][2] + H[2][2];
    if (w <= 0) { plane3d.innerHTML = ''; return; }
    pts.push((((x / w + 1) / 2) * cv.width) / d + ',' + (((1 - y / w) / 2) * cv.height) / d);
  }
  plane3d.innerHTML = '<polygon points="' + pts.join(' ') + '"/>';
}
function setOblique() {   // 2D: height drawn as an offset up and to the side (the "2D depth look")
  const a = (kit.get('d2Angle') * Math.PI) / 180, k = kit.get('d2Depth');
  R.obl = [Math.cos(a) * k, -Math.sin(a) * k];
}
// 2D: the layers in order. A layer with Repeats behind first gets its copies, drawn from a scratch image of the layer,
// each pushed back along the 2D depth look direction (opposite to where height rises), scaled, turned and faded.
let rep2d = null, lyScratch = null;
function layerScratch(t) {
  if (!lyScratch || lyScratch.w !== t.w || lyScratch.h !== t.h) { if (lyScratch) R.freeTarget(lyScratch); lyScratch = R.makeTarget(t.w, t.h); }
  return lyScratch;
}
function drawLayers2D(target, e, stampsOf) {
  const t = target || R.art, list = orderedStrokes();
  const D = Math.PI / 180, ma = Math.max(t.w, t.h), hx = t.w / ma, hy = t.h / ma, unit = Math.min(t.w, t.h);
  const fogRgb = hexRgb(kit.get('bg')), fogK = kit.get('d3Fog');
  let i = 0;
  while (i < list.length) {
    const n = layerOf(list[i]); let j = i;
    while (j < list.length && layerOf(list[j]) === n) j++;
    const group = list.slice(i, j), L = lyOf(n), reps = Math.round(L.lyRepeat);
    const apart = layerApart(L), dst = apart ? layerScratch(t) : target;   // opacity / blend: the layer on its own first
    const dstT = dst || R.art;
    if (apart) R.clear(dst);
    if (reps > 0 && (R.obl[0] || R.obl[1] || L.lyScale !== 1 || L.lyTwist)) {
      if (!rep2d || rep2d.w !== t.w || rep2d.h !== t.h) { if (rep2d) R.freeTarget(rep2d); rep2d = R.makeTarget(t.w, t.h); }
      R.clear(rep2d);
      for (const st of group) R.drawStamps(stampsOf(st), e.S, blendOf(st), rep2d, lensOf(st));
      for (let k = reps; k >= 1; k--) {
        const dx = -R.obl[0] * k * L.lyDepth * unit, dy = -R.obl[1] * k * L.lyDepth * unit;   // pixels, y down
        const mvp = new Float32Array([1 / hx, 0, 0, 0, 0, -1 / hy, 0, 0, 0, 0, 0, 0, (2 * dx) / t.w, (2 * dy) / t.h, 0, 1]);
        R.drawPlanes(dstT, t.w, t.h, [{ tex: rep2d.tex, z: 0, scale: Math.pow(L.lyScale, k), rot: k * L.lyTwist * D, a: Math.pow(1 - L.lyFade, k), fog: (fogK * k) / reps }], { mvp, half: [hx, hy], fog: fogRgb });
      }
    }
    for (const st of group) R.drawStamps(stampsOf(st), e.S, blendOf(st), dst, lensOf(st));
    if (apart) R.compositeLayer(dst, t, LAYER_MODE[L.lyBlend] || 0, L.lyOpacity);
    i = j;
  }
}
// ── layer tools (each one is a single undo step) ──
function lySnap() { return { pairs: doc.strokes.map((s) => [s, layerOf(s)]), layers: JSON.parse(JSON.stringify(doc.layers)) }; }
function lyRestore(sn) { doc.strokes = sn.pairs.map((p) => p[0]); for (const [st, l] of sn.pairs) st.layer = l; doc.layers = JSON.parse(JSON.stringify(sn.layers)); }
function layerOp(op) {
  if (live) return;
  const n = +kit.get('layer') || 1, before = lySnap();
  const on = doc.strokes.filter((s) => layerOf(s) === n);
  let msg = '', go = n;
  if (op === 'back' || op === 'fwd') {
    const m = op === 'back' ? n - 1 : n + 1;
    if (m < 1 || m > 8) { kit.toast(op === 'back' ? 'Layer 1 is already at the back' : 'Layer 8 is already at the front'); return; }
    for (const st of doc.strokes) { const l = layerOf(st); if (l === n) st.layer = m; else if (l === m) st.layer = n; }
    const a = doc.layers[n], b = doc.layers[m];
    if (b) doc.layers[n] = b; else delete doc.layers[n];
    if (a) doc.layers[m] = a; else delete doc.layers[m];
    go = m; msg = 'Layer ' + n + ' is now layer ' + m;
  } else if (op === 'merge') {
    if (n === 1) { kit.toast('Layer 1 has no layer below it'); return; }
    if (!on.length) { kit.toast('Layer ' + n + ' is empty'); return; }
    for (const st of on) st.layer = n - 1;
    go = n - 1; msg = on.length + ' stroke' + (on.length > 1 ? 's' : '') + ' merged into layer ' + (n - 1);
  } else if (op === 'take') {
    const st = doc.strokes[doc.strokes.length - 1];
    if (!st) { kit.toast('Draw something first'); return; }
    if (layerOf(st) === n) { kit.toast('The last stroke is already on layer ' + n); return; }
    msg = 'Last stroke moved from layer ' + layerOf(st) + ' to layer ' + n;
    st.layer = n;
  } else if (op === 'clear') {
    if (!on.length) { kit.toast('Layer ' + n + ' is already empty'); return; }
    doc.strokes = doc.strokes.filter((s) => layerOf(s) !== n);
    msg = 'Layer ' + n + ' cleared (Undo brings it back)';
  }
  undoSt.push({ t: 'ly', before, after: lySnap() }); redoSt = [];
  afterLayerChange(go);
  kit.toast(msg);
}
function afterLayerChange(go) {
  dirty = true; curPoly = null; preview = null; L3.all = true;
  echoBreak = Math.min(echoBreak, doc.strokes.length);
  if (go && go !== (+kit.get('layer') || 1)) kit.set('layer', String(go));
  loadLayerFields();
  renderAll(); requestDraw(); syncHistory(); syncPolyButtons();
}
// ── snap the 3D view: named views and 90° steps, eased along the shortest way round ──
const SNAPS = { front: [0, 0, 0], back: [180, 0, 0], left: [90, 0, 0], right: [-90, 0, 0], top: [0, 90, 0], bottom: [0, -90, 0] };
let snapAnim = 0;
function snapView(v) {
  const cur = [kit.get('d3Yaw'), kit.get('d3Pitch'), kit.get('d3Roll')];
  let to;
  if (SNAPS[v]) to = SNAPS[v].slice();
  else {
    const [kind, sgn] = [v.slice(0, -1), v.endsWith('+') ? 1 : -1], i = { turn: 0, tilt: 1, roll: 2 }[kind];
    to = cur.slice(); to[i] = wrap180(Math.round((cur[i] + 90 * sgn) / 90) * 90);
  }
  if (!kit.get('view3d')) kit.set('view3d', true);
  cancelAnimationFrame(snapAnim);
  const d = to.map((x, i) => wrap180(x - cur[i])), t0 = performance.now(), dur = 320;
  const tick = (now) => {
    const u = Math.min(1, (now - t0) / dur), e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
    kit.set('d3Yaw', wrap180(cur[0] + d[0] * e)); kit.set('d3Pitch', wrap180(cur[1] + d[1] * e)); kit.set('d3Roll', wrap180(cur[2] + d[2] * e));
    if (u < 1) snapAnim = requestAnimationFrame(tick); else { snapAnim = 0; kit.commit(); }
  };
  snapAnim = requestAnimationFrame(tick);
}
function reset3d() {
  for (const k of ['d3Yaw', 'd3Pitch', 'd3Roll', 'd3Fov', 'd3Zoom']) { const p = kit.params[k]; if (p && p.def) kit.set(k, p.def.value); }
  kit.commit();
}

// ───────────────────────── replay + video ─────────────────────────
const rec = new Recorder(document.createElement('canvas'));
const recCtx = rec.canvas.getContext('2d');
let recTarget = null, recTimer = 0, liveRec = false;
let replaying = null;
function recSize() {
  const s = +kit.get('recSize'), A = doc.W / doc.H;
  let w, h;
  if (A >= 1) { h = s; w = Math.min(3840, Math.round(s * A)); } else { w = s; h = Math.min(3840, Math.round(s / A)); }
  return [Math.max(2, w & ~1), Math.max(2, h & ~1)];
}
function captureFrame() {   // returns a promise when frames go straight to the encoder (await it when rendering off-screen)
  if (!rec.active || !recTarget) return;
  let px;
  if (kit.get('view3d')) {
    draw3D(recTarget, recTarget.w, recTarget.h, true);
    px = R.read(recTarget);
  } else {
    const o = compositeOpts(true), k = recTarget.w / R.art.w, now = clockNow();
    o.off = [0, 0, k];
    R.composite(recTarget, recTarget.w, recTarget.h, o);
    for (const g of growing) R.overlayTo(recTarget, grownStamps(g, now), g.S, k, g.lens);
    px = R.read(recTarget);
  }
  if (rec.mode === 'wc') return rec.pushRGBA(px, recTarget.w, recTarget.h);
  recCtx.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), recTarget.w, recTarget.h), 0, 0);
  rec.onFrame();
}
// bitrate: Auto scales with pixels × frames per second (dense stamp art needs a lot), capped at 100 Mbps
function recMbps(w, h, fps) {
  const q = kit.get('recQ') || 'auto';
  if (q === 'custom') return +kit.get('recMbps');
  const bpp = { auto: 0.2, high: 0.32, max: 0.5 }[q] || 0.2;
  return Math.max(4, Math.min(100, Math.round((w * h * fps * bpp) / 1e6)));
}
const canOffline = () => kit.get('recFmt') === 'mp4' && recordingSupport().mp4 === 'webcodecs';
// off-screen: draw frame i at time t0 + i/fps, encode it, repeat; the page shows progress, nothing is dropped
async function renderFrames(t0, n, drawFrame) {
  const fps = +kit.get('recFps');
  recBadge.hidden = false;
  try {
    for (let i = 0; i < n || n < 0; i++) {
      if (!rec.active) return false;
      vnow = t0 + (i * 1000) / fps;
      const more = drawFrame(i, vnow);
      await captureFrame();
      vnow = null;
      if (i % 3 === 0) {
        recTime.textContent = n > 0 ? Math.round((100 * (i + 1)) / n) + '%' : i + 1 + ' frames';
        drawNow();
        await new Promise((r) => setTimeout(r, 0));
      }
      if (more === false) break;
    }
  } finally { vnow = null; }
  return true;
}
async function startRec(offline) {
  const [w, h] = recSize();
  rec.canvas.width = w; rec.canvas.height = h;
  try { recTarget = R.makeTarget(w, h); } catch (e) { kit.toast(e.message); return false; }
  if (!offline) captureFrame();
  try { await rec.start(kit.get('recFmt'), +kit.get('recFps'), recMbps(w, h, +kit.get('recFps')), { offline }); } catch (e) {
    R.freeTarget(recTarget); recTarget = null;
    kit.toast(e.message); return false;
  }
  recBadge.hidden = false;
  if (offline) { recTime.textContent = '0%'; return true; }
  captureFrame();
  const t0 = performance.now();
  recTimer = setInterval(() => { const s = Math.floor((performance.now() - t0) / 1000); recTime.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }, 250);
  return true;
}
async function stopRec() {
  clearInterval(recTimer); recBadge.hidden = true; liveRec = false;
  if (!rec.active) return;
  try {
    const blob = await rec.stop();
    download(blob, APP + '.' + (rec.format === 'mp4' ? 'mp4' : 'webm'));
    kit.toast('Video saved');
  } catch (e) { kit.toast('Recording failed: ' + e.message); }
  R.freeTarget(recTarget); recTarget = null;
}
async function recordLive() {
  if (rec.active) { if (replaying) stopReplay(); await stopRec(); return; }
  if (!(await startRec())) return;
  liveRec = true;
  kit.toast('Recording: draw, then press Record live / stop (or the red badge)');
  const loop = () => { if (!liveRec) return; requestDraw(); requestAnimationFrame(loop); };
  loop();
}
recBadge.addEventListener('click', () => { if (replaying) stopReplay(); stopRec(); });

async function replay(record) {
  if (!doc.strokes.length) { kit.toast('Draw something first'); return; }
  if (rec.active) await stopRec();
  stopReplay();
  endPoly();
  const total = doc.strokes.reduce((n, s) => n + (s.pts.length >> 2), 0);
  const dur = kit.get('replayDur') * 1000;
  const offline = record && canOffline();
  if (record && !(await startRec(offline))) return;
  R.clear(R.art);
  const st = { si: 0, gen: null, fed: 0, total, t0: offline ? 0 : performance.now(), e: env(), record, end: 0, raf: 0, offline };
  replaying = st;
  const step = (now) => {
    if (replaying !== st) return false;
    const target = Math.min(total, Math.ceil(total * Math.min(1, (now - st.t0) / dur)));
    while (st.fed < target && st.si < doc.strokes.length) {
      const s = doc.strokes[st.si];
      if (!st.gen) st.gen = new StrokeGen(s, st.e);
      const before = st.gen.i, need = Math.min(st.gen.count(), before + (target - st.fed));
      emitStamps(st.gen.feed(need), st.e.S, s);
      st.fed += st.gen.i - before;
      if (st.gen.done()) { st.si++; st.gen = null; }
    }
    if (offline) return !(st.fed >= total && !growing.length && (st.end || (st.end = now)) && now - st.end > 1200);   // renderFrames captures
    drawQueued = false; drawNow();
    if (record) captureFrame();
    if (st.fed >= total && !growing.length) {
      if (!st.end) st.end = now;
      if (now - st.end > (record ? 1200 : 0)) { replaying = null; if (record) stopRec(); return; }
    }
    st.raf = requestAnimationFrame(step);
  };
  if (offline) {
    kit.toast('Rendering the replay at ' + kit.get('recFps') + ' fps…');
    await renderFrames(0, -1, (i, t) => step(t));
    if (replaying === st) replaying = null;
    await stopRec();
    renderAll();
    return;
  }
  st.raf = requestAnimationFrame(step);
}
function stopReplay() {
  if (!replaying) return;
  cancelAnimationFrame(replaying.raf);
  const wasRec = replaying.record;
  replaying = null;
  renderAll();
  if (wasRec && rec.active) stopRec();
}

// ───────────────────────── brush picker ─────────────────────────
// My brushes: saved settings (shape, path, dynamics and colors) kept in this browser; export / import as JSON
const MY = 'My brushes';
let myBrushes = (store.get('myBrushes', []) || []).filter((b) => b && b.id && b.set);
const MY_KEYS = Object.keys(BRUSH_DEFAULTS).concat(['size', 'cmode', 'color', 's1', 's2', 's3', 's4', 's5', 'palette', 'cycle', 'grad', 'gradLen',
  'hueJit', 'litJit', 'sample', 'sym', 'symN', 'wpGroup', 'wpCell', 'wpAspect', 'wpFit']);
const allBrushes = () => myBrushes.concat(BRUSHES);
const getBrush = (id) => BRUSH_BY_ID[id] || myBrushes.find((b) => b.id === id);
const pickerCats = () => [MY].concat(CATEGORIES);
function saveMyBrushes() { store.set('myBrushes', myBrushes); }
function brushSnapshot() {
  const set = {};
  for (const k of MY_KEYS) { const v = kit.values[k]; if (v !== undefined) set[k] = v && typeof v === 'object' ? JSON.parse(JSON.stringify(v)) : v; }
  return set;
}
function saveCurrentAsBrush() {
  const name = (window.prompt('Name this brush', 'My brush ' + (myBrushes.length + 1)) || '').trim();
  if (!name) return;
  const b = { cat: MY, name: name.slice(0, 40), id: 'my-' + Date.now().toString(36), set: brushSnapshot(), mine: true };
  myBrushes.push(b); saveMyBrushes();
  activeBrush = b.id; store.set('brush', b.id);
  curCat = MY; store.set('cat', MY); fillPicker();
  kit.toast('Saved "' + b.name + '" to My brushes');
}
function myActive() {
  const b = myBrushes.find((x) => x.id === activeBrush);
  if (!b) kit.toast('Pick one of your brushes first');
  return b;
}
function renameMyBrush() {
  const b = myActive(); if (!b) return;
  const name = (window.prompt('Rename brush', b.name) || '').trim();
  if (name) { b.name = name.slice(0, 40); saveMyBrushes(); fillPicker(); }
}
function updateMyBrush() {
  const b = myActive(); if (!b) return;
  b.set = brushSnapshot(); saveMyBrushes(); fillPicker();
  kit.toast('Updated "' + b.name + '" with the current settings');
}
function deleteMyBrush() {
  const b = myActive(); if (!b) return;
  if (!window.confirm('Delete "' + b.name + '"?')) return;
  myBrushes = myBrushes.filter((x) => x !== b); saveMyBrushes();
  delete autoMarks[b.id]; store.set('autoMarks', autoMarks);
  activeBrush = ''; fillPicker();
}
function exportMyBrushes() {
  if (!myBrushes.length) { kit.toast('No brushes of your own yet'); return; }
  download(new Blob([JSON.stringify({ app: APP, kind: 'brushes', version: VERSION, brushes: myBrushes })], { type: 'application/json' }), APP + ' brushes.json');
}
function importMyBrushes(j) {
  const list = (j.brushes || []).filter((b) => b && b.name && b.set && typeof b.set === 'object');
  let n = 0;
  for (const b of list) {
    const clash = myBrushes.some((x) => x.id === b.id) || !/^my-/.test(b.id || '');
    myBrushes.push({ cat: MY, name: String(b.name).slice(0, 40), id: clash ? 'my-' + Date.now().toString(36) + '-' + (n++) : b.id, set: b.set, mine: true });
  }
  saveMyBrushes(); curCat = MY; store.set('cat', MY); fillPicker();
  kit.toast('Imported ' + list.length + ' brush' + (list.length === 1 ? '' : 'es'));
}

let activeBrush = store.get('brush', DEFAULT_BRUSH);
let curCat = store.get('cat', (getBrush(activeBrush) || BRUSHES[0]).cat);
let pickerEl = null, thumbJob = 0;
const TW = 144, TH = 88;
// Auto brush picks: per brush ✓ (use) or ✕ (never use); marked in the picker while "Mark for Auto" is on
let autoMarks = store.get('autoMarks', {}) || {};
let markMode = false;
function setMark(id, v) { if (v) autoMarks[id] = v; else delete autoMarks[id]; store.set('autoMarks', autoMarks); }
function markCounts(cat) {
  let y = 0, n = 0;
  for (const b of allBrushes()) if (!cat || b.cat === cat) { if (autoMarks[b.id] === 1) y++; else if (autoMarks[b.id] === -1) n++; }
  return [y, n];
}
function setMarkMode(on) {
  markMode = !!on;
  if (!pickerEl) return;
  pickerEl.bar.hidden = !markMode;
  pickerEl.markBtn.classList.toggle('on', markMode);
  pickerEl.list.classList.toggle('marking', markMode);
  if (markMode) kit.toast('Tap brushes: ✓ use in Auto · ✕ never use · tap again to clear');
}
function syncMarks() {
  if (!pickerEl) return;
  for (const b of pickerEl.list.children) {
    const v = autoMarks[b.dataset.id] || 0;
    b.dataset.mark = v === 1 ? 'yes' : v === -1 ? 'no' : '';
  }
  for (const b of pickerEl.cats.children) {
    if (!b.dataset.cat) continue;
    const [y, n] = markCounts(b.dataset.cat);
    b.querySelector('i').textContent = (y ? ' ✓' + y : '') + (n ? ' ✕' + n : '');
  }
  const [y, n] = markCounts(null);
  pickerEl.sum.textContent = (y || n) ? 'Auto: ' + y + ' ✓ · ' + n + ' ✕' : 'Auto: no marks';
}
function buildPicker(grid, k) {
  grid.classList.add('km-pick-grid');
  const cats = document.createElement('div');
  cats.className = 'km-cats';
  for (const c of pickerCats()) {
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.cat = c; b.innerHTML = c + '<i></i>';
    b.addEventListener('click', () => { curCat = c; store.set('cat', c); fillPicker(); });
    cats.appendChild(b);
  }
  const markBtn = document.createElement('button');
  markBtn.type = 'button'; markBtn.className = 'km-markbtn'; markBtn.textContent = '✓✕ Mark for Auto';
  markBtn.title = 'Choose which brushes Auto may use (✓) or must skip (✕)';
  markBtn.addEventListener('click', () => setMarkMode(!markMode));
  cats.appendChild(markBtn);
  const saveBtn = document.createElement('button');
  saveBtn.type = 'button'; saveBtn.className = 'km-savebtn'; saveBtn.textContent = '＋ Save brush';
  saveBtn.title = 'Save the current settings (shape, path, dynamics, colors) as a brush in My brushes';
  saveBtn.addEventListener('click', saveCurrentAsBrush);
  cats.appendChild(saveBtn);
  const bar = document.createElement('div');
  bar.className = 'km-markbar'; bar.hidden = true;
  const sum = document.createElement('span');
  const mk = (label, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title; b.addEventListener('click', fn); bar.appendChild(b); return b; };
  bar.appendChild(sum);
  const catSet = (v) => () => { for (const br of allBrushes()) if (br.cat === curCat) setMark(br.id, v); syncMarks(); };
  mk('All ✓', 'Use every brush in this category', catSet(1));
  mk('All ✕', 'Skip every brush in this category', catSet(-1));
  mk('Clear', 'Clear the marks in this category', catSet(0));
  mk('Clear all', 'Clear every mark in every category', () => { autoMarks = {}; store.set('autoMarks', autoMarks); syncMarks(); });
  mk('Done', 'Back to picking a brush to draw with', () => setMarkMode(false)).className = 'km-done';
  const mybar = document.createElement('div');
  mybar.className = 'km-mybar';
  const mb = (label, title, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.title = title; b.addEventListener('click', fn); mybar.appendChild(b); };
  mb('＋ Save current', 'Save the current settings as a new brush', saveCurrentAsBrush);
  mb('Update', 'Overwrite the selected brush with the current settings', updateMyBrush);
  mb('Rename', 'Rename the selected brush', renameMyBrush);
  mb('Delete', 'Delete the selected brush', deleteMyBrush);
  mb('Export', 'Save all your brushes to a .json file', exportMyBrushes);
  mb('Import', 'Load brushes from a Kosmema brushes .json file', () => openFile('drawing'));
  const list = document.createElement('div');
  list.className = 'km-brushes';
  grid.append(cats, bar, mybar, list);
  pickerEl = { cats, list, bar, mybar, sum, markBtn, kit: k };
  fillPicker();
}
function fillPicker() {
  if (!pickerEl) return;
  for (const b of pickerEl.cats.children) b.classList.toggle('on', b.dataset.cat === curCat);
  const list = pickerEl.list;
  list.innerHTML = '';
  const items = allBrushes().filter((b) => b.cat === curCat);
  pickerEl.mybar.hidden = curCat !== MY;
  if (curCat === MY && !items.length) {
    const p = document.createElement('p');
    p.className = 'km-empty';
    p.textContent = 'No brushes of your own yet. Set up a look you like, then press ＋ Save brush.';
    list.appendChild(p);
  }
  for (const br of items) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'km-brush' + (br.id === activeBrush ? ' on' : ''); b.dataset.id = br.id;
    b.title = br.cat + ' · ' + br.name;
    const c = document.createElement('canvas'); c.width = TW; c.height = TH;
    const s = document.createElement('span'); s.textContent = br.name;
    const badge = document.createElement('em'); badge.className = 'km-mark';
    b.append(c, s, badge);
    b.addEventListener('click', () => {
      if (!markMode) { applyBrush(br.id); return; }
      const v = autoMarks[br.id] || 0;
      setMark(br.id, v === 0 ? 1 : v === 1 ? -1 : 0);
      syncMarks();
    });
    list.appendChild(b);
  }
  syncMarks();
  queueThumbs();
}
function queueThumbs() {
  const job = ++thumbJob;
  const btns = pickerEl ? [...pickerEl.list.children] : [];
  let i = 0;
  const next = () => {
    if (job !== thumbJob) return;
    const t0 = performance.now();
    while (i < btns.length && performance.now() - t0 < 12) drawThumb(btns[i++]);
    if (i < btns.length) setTimeout(next, 0);
  };
  setTimeout(next, 30);
}
function thumbStroke(br, k) {
  const s = {};
  for (const key of STROKE_KEYS) s[key] = k.values[key];
  Object.assign(s, BRUSH_DEFAULTS, { size: k.values.size }, br.set);
  const Z = 3.6;   // a close-up: lengths scaled up for the small tile
  s.size *= Z; s.gridSize *= Z; s.reach *= Z; s.outline *= Z * 1.1; s.lineW *= Z * 1.6;
  s.size = Math.min(s.size, 40);
  s.sym = 'none';
  if (s.cmode === 'photo' && !photo) s.cmode = 'swatch';
  const ci = s.cmode === 'next' ? 0 : undefined;
  const pts = [], poly = s.path === 'poly';
  if (s.path === 'frame') return { tool: 'draw', s, seed: 12345, pts: [0.1, 0.16, 0, 0.5, 0.9, 0.84, 400, 0.5], poly: false, closed: false };
  s.spacing = Math.min(s.spacing, 140);   // big ornaments: still show a few in the tile
  if (s.path === 'frieze') {
    for (let i = 0; i < 40; i++) pts.push(0.06 + 0.88 * i / 39, 0.62, i * 18, 0.5);
    return { tool: 'draw', s, seed: 12345, pts, poly: false, closed: false, ci };
  }
  const n = poly ? 6 : 60;
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1);
    const x = (0.1 + 0.8 * t), y = 0.5 + 0.26 * Math.sin(t * Math.PI * 2.2 + 0.3);
    pts.push(x, y, t * 700, 0.5);
  }
  return { tool: 'draw', s, seed: 12345, pts, poly, closed: false, ci };
}
function drawThumb(btn) {
  const br = getBrush(btn.dataset.id), k = pickerEl.kit;
  if (!br) return;
  const st = thumbStroke(br, k);
  const o = { bg: hexRgb(k.values.bg), photoA: 0, pm: [1, 1, 0, 0], paste: [0, 0, 0] };
  try {
    const px = R.renderPixels(TW, TH, (t) => { const e = env(TW, TH); R.drawStamps(new StrokeGen(st, e).all(), e.S, blendOf(st), t, lensOf(st)); }, o);
    btn.firstChild.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), TW, TH), 0, 0);
  } catch (e) { /* lost context etc. */ }
}
const THUMB_KEYS = new Set(['palette', 'cmode', 'color', 's1', 's2', 's3', 's4', 's5', 'grad', 'gradLen', 'cycle', 'bg', 'hueJit', 'litJit']);
let thumbT = 0;

function applyBrush(id) {
  const br = getBrush(id); if (!br) return;
  const vals = Object.assign({}, BRUSH_DEFAULTS, br.set);
  if (br.set.size == null) delete vals.size;
  if (br.mine) store.set('brushSym', false);   // your own brush keeps exactly the symmetry it was saved with
  else if (br.set.sym) store.set('brushSym', true);
  else if (store.get('brushSym', false)) { vals.sym = 'none'; store.set('brushSym', false); }   // undo a Deco brush's mirror
  for (const key in vals) kit.set(key, vals[key]);
  kit.commit();
  activeBrush = id; store.set('brush', id);
  if (pickerEl) for (const b of pickerEl.list.children) b.classList.toggle('on', b.dataset.id === id);
  if (tool === 'pick' || tool === 'pan') setTool('draw');
}

function randomSwatches() {
  kit.set('palette', 'custom');
  const h0 = Math.random(), mode = Math.floor(Math.random() * 3);
  for (let i = 0; i < 5; i++) {
    const h = mode === 0 ? h0 + i * 0.2 : mode === 1 ? h0 + (i % 2) * 0.5 + i * 0.03 : h0 + i * 0.06;
    kit.set('s' + (i + 1), rgbHex(hslRgb([h, 0.55 + Math.random() * 0.35, 0.35 + Math.random() * 0.4])));
  }
  kit.commit();
}

// ───────────────────────── dice: randomize a section or one of its groups ─────────────────────────
let GROUPS = null;   // section id -> [{ label, ids }]
function randomizeIds(ids) {
  for (const id of ids) {
    const p = kit.params[id];
    if (!p || p.def.norand || p.type === 'button') continue;
    const d = p.def;
    if (p.type === 'num') {
      if (d.rndZero && Math.random() < d.rndZero) { kit.set(id, 0); continue; }
      const lo = d.rnd ? d.rnd[0] : p.min, hi = d.rnd ? d.rnd[1] : p.max;
      let v = d.log && lo > 0 ? lo * Math.pow(hi / lo, Math.random()) : lo + Math.random() * (hi - lo);
      if (d.int) v = Math.round(v);
      kit.set(id, v);
    } else if (p.type === 'choice') {
      const opts = p.opts.filter((o) => !(d.rndSkip || []).includes(o.v));
      if (opts.length) kit.set(id, opts[Math.floor(Math.random() * opts.length)].v);
    } else if (p.type === 'toggle' && d.rand) kit.set(id, Math.random() < 0.5);
    else if (p.type === 'color') kit.set(id, rgbHex(hslRgb([Math.random(), 0.5 + Math.random() * 0.4, 0.4 + Math.random() * 0.35])));
  }
}
// keep a random result drawable
function randomFixups(touched) {
  const k = kit, t = (id) => touched.includes(id);
  if (t('path') && (k.get('path') === 'poly' || k.get('path') === 'frame')) k.set('path', 'chain');
  if (k.get('shape') === 'none' && ['stamp', 'frieze'].includes(k.get('path'))) {
    if (t('shape')) k.set('shape', 'circle'); else k.set('path', 'chain');
  }
  if (k.get('shape') === 'none' && k.get('lineW') < 0.5) k.set('lineW', 2);
  if (t('cmode') && k.get('cmode') === 'photo' && !photo) k.set('cmode', 'swatch');
  if (t('blend') && Math.random() < 0.6) k.set('blend', 'normal');
  if (t('sym') && Math.random() < 0.35) k.set('sym', 'none');
  if (t('lens') && Math.random() < 0.7) k.set('lens', 'off');
  if (t('shape2') && Math.random() < 0.6) { k.set('shape2', 'off'); k.set('shape3', 'off'); }
  if (t('shape3') && k.get('shape2') === 'off') k.set('shape3', 'off');
  if (t('outline') && !k.get('fill') && k.get('outline') < 0.6) k.set('outline', 1.5);
  if (t('spacing') && k.get('grid')) k.set('gridSize', clamp(k.get('size'), 2, 8));
}
function randomizeGroups(list, sectionWide) {
  const ids = [].concat(...list.map((g) => g.ids));
  randomizeIds(ids);
  if (sectionWide && ids.includes('palette') && Math.random() < 0.3) randomSwatches();
  randomFixups(ids);
  kit.commit();
  activeBrush = ''; if (pickerEl) for (const b of pickerEl.list.children) b.classList.remove('on');
}
function randomBrush() {
  const pool = allBrushes(), br = pool[Math.floor(Math.random() * pool.length)];
  curCat = br.cat; store.set('cat', curCat); fillPicker();
  applyBrush(br.id);
  kit.toast('Brush: ' + br.cat + ' · ' + br.name);
}
const DICE_SVG = SnickerKit.icon('random');
function diceBtn(title, fn, cls) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'km-dice ' + (cls || ''); b.title = title; b.innerHTML = DICE_SVG;
  b.addEventListener('pointerdown', (e) => e.stopPropagation());   // not a palette drag
  b.addEventListener('click', (e) => { e.stopPropagation(); fn(); });
  return b;
}
// Reset buttons: the palette header resets the whole section, each group heading resets that group (back to the app's defaults)
const RESET_SVG = SnickerKit.icon('reset');
function resetIds(ids, label) {
  for (const id of ids) { const p = kit.params[id]; if (p && p.def && !p.def.run && p.def.type !== 'group') kit.set(id, p.def.value); }
  kit.commit();
  activeBrush = ''; if (pickerEl) for (const b of pickerEl.list.children) b.classList.remove('on');
  kit.toast('Reset ' + label);
}
function resetBtn(title, fn, cls) {
  const b = diceBtn(title, fn, cls);
  b.classList.add('km-reset'); b.innerHTML = RESET_SVG;
  return b;
}
function installResets(defs) {
  for (const sd of defs) {
    if (!sd.params) continue;
    const pal = document.querySelector('.sk-pal[data-sec="' + sd.id + '"]');
    if (!pal) continue;
    const head = pal.querySelector('.sk-pal-head');
    const body = document.querySelector('.sk-pal[data-sec="' + sd.id + '"] .sk-pal-body > .sk-grid, .sk-sec[data-sec="' + sd.id + '"] > .sk-grid');
    const all = [].concat(...GROUPS[sd.id].map((g) => g.ids));
    const title = 'Reset all of ' + sd.title;
    const fn = () => resetIds(all, sd.title);
    if (head) head.insertBefore(resetBtn(title, fn), head.querySelector('.sk-pin'));
    if (body) {   // phones: the dice row at the top of the tab gets it too (sections without dice get their own row)
      let row = body.querySelector(':scope > .km-dicerow');
      if (!row) {
        row = document.createElement('div'); row.className = 'km-dicerow';
        row.append(Object.assign(document.createElement('span'), { textContent: '' }));
        body.insertBefore(row, body.firstChild);
      }
      const r = resetBtn(title, fn); r.classList.add('km-reset-row');
      row.append(r, Object.assign(document.createElement('span'), { textContent: 'Reset' }));
    }
    if (!body) continue;
    for (const h of body.querySelectorAll(':scope > .sk-grp')) {
      const g = GROUPS[sd.id].find((x) => x.label === h.textContent.trim());
      if (!g || !g.ids.length) continue;
      h.classList.add('km-grp');
      h.appendChild(resetBtn('Reset ' + g.label, () => resetIds(g.ids, g.label), 'km-dice-sm'));
    }
  }
}
function installDice(defs) {
  GROUPS = groupsOf(defs);
  for (const sd of defs) {
    const pal = document.querySelector('.sk-pal[data-sec="' + sd.id + '"]');
    if (!pal) continue;
    // the section body lives in the palette on desktop and in the tab panel on phones (the kit moves it)
    const head = pal.querySelector('.sk-pal-head');
    const body = document.querySelector('.sk-pal[data-sec="' + sd.id + '"] .sk-pal-body > .sk-grid, .sk-sec[data-sec="' + sd.id + '"] > .sk-grid');
    let fn = null, title = '';
    if (sd.id === 'brushes') { fn = randomBrush; title = 'Random brush'; }
    else if (DICE_SECTIONS.includes(sd.id)) { fn = () => randomizeGroups(GROUPS[sd.id], true); title = 'Randomize all of ' + sd.title; }
    if (!fn) continue;
    if (head) head.insertBefore(diceBtn(title, fn), head.querySelector('.sk-pin'));
    // phones: the palette header is hidden, so the section also gets a dice row at the top of its body
    if (body) {
      const row = document.createElement('div');
      row.className = 'km-dicerow';
      row.append(diceBtn(title, fn), Object.assign(document.createElement('span'), { textContent: title }));
      body.insertBefore(row, body.firstChild);
    }
    if (sd.id === 'brushes' || !body) continue;
    const heads = [...body.querySelectorAll(':scope > .sk-grp')];
    for (const h of heads) {
      const g = GROUPS[sd.id].find((x) => x.label === h.textContent.trim());
      if (!g || !g.ids.some((id) => kit.params[id] && !kit.params[id].def.norand)) continue;
      h.classList.add('km-grp');
      h.appendChild(diceBtn('Randomize ' + g.label, () => randomizeGroups([g], false), 'km-dice-sm'));
    }
  }
}

// ───────────────────────── Auto: strokes along the photo's contours ─────────────────────────
async function autoGenerate() {
  if (!photo) { kit.toast('Open a photo first: Auto follows its contours'); return; }
  stopReplay(); endPoly();
  const v = kit.values;
  let replaced = null;   // the previous Auto pass, swapped out (Undo brings it back)
  if (v.autoReplace) {
    const last = undoSt[undoSt.length - 1];
    if (last && last.t === 'batch' && last.auto) {
      replaced = last.strokes;
      const gone = new Set(replaced);
      doc.strokes = doc.strokes.filter((s) => !gone.has(s));
    }
  }
  kit.toast('Tracing the photo…');
  await new Promise((r) => setTimeout(r, 30));
  const t0 = performance.now();
  const field = buildField(photo, doc.W / doc.H, v.autoSmooth);
  const rng = mulberry32((Math.random() * 4294967296) >>> 0);
  const lines = traceLines(field, {
    mode: v.autoFollow, maxLines: v.autoLines, gap: v.autoGap / 100, minLen: v.autoMin / 100, maxLen: v.autoMax / 100, edge: v.autoEdge
  }, rng);
  const base = snapshot();
  const cat = (getBrush(activeBrush) || {}).cat || curCat;
  // ✓ marks: "My ✓ brushes" uses only those; ✕ marks are never used by any random mode
  const every = allBrushes();
  let pool = v.autoBrush === 'picked' ? every.filter((b) => autoMarks[b.id] === 1)
    : v.autoBrush === 'any' ? every : every.filter((b) => b.cat === cat);
  pool = pool.filter((b) => autoMarks[b.id] !== -1);
  if (v.autoBrush !== 'current' && !pool.length) {
    if (replaced) doc.strokes.push(...replaced);
    renderAll();
    kit.toast(v.autoBrush === 'picked' ? 'No brushes marked ✓ yet: use Choose brushes…' : 'Every brush here is marked ✕');
    return;
  }
  const ax = doc.W / Math.min(doc.W, doc.H), ay = doc.H / Math.min(doc.W, doc.H);
  const made = [];
  const settingsFor = (br, sizeMul) => {
    const s = Object.assign({}, base);
    if (br) { Object.assign(s, BRUSH_DEFAULTS, br.set); if (br.set.size == null) s.size = base.size; }
    s.size *= sizeMul;
    if (s.path === 'poly' || s.path === 'frame' || s.path === 'echo') s.path = 'chain';
    s.sym = 'none';
    if (v.autoColor === 'photo') { s.cmode = 'photo'; s.sample = 'center'; }
    return s;
  };
  // base layer: rows of a mosaic brush across the whole canvas
  if (v.autoBase !== 'none' && BRUSH_BY_ID[v.autoBase]) {
    const s = settingsFor(BRUSH_BY_ID[v.autoBase], 1);
    s.spacing = Math.min(s.spacing, 35);   // close enough that every grid cell along the row gets its tile
    s.cmode = 'photo'; s.sample = 'area';  // the base is always a mosaic of the photo
    const step = Math.max(0.004, (s.grid ? s.gridSize : s.size * 0.8) / 100);
    for (let y = step / 2; y < ay; y += step) {
      const pts = [];
      for (let x = 0, i = 0; x <= ax + 0.001; x += 0.01, i++) pts.push(+(x / ax).toFixed(5), +(y / ay).toFixed(5), i * 15, 0.5);
      made.push({ tool: 'draw', s, seed: (rng() * 4294967296) >>> 0, pts });
    }
  }
  // contour lines; time stamps give a steady drawing speed
  for (const L of lines) {
    const br = v.autoBrush === 'current' ? null : pool[Math.floor(rng() * pool.length)];
    const s = settingsFor(br, v.autoSize);
    const pts = [];
    let t = 0, px = L[0][0] * ax, py = L[0][1] * ay;
    for (const [u, w] of L) {
      const x = u * ax, y = w * ay;
      t += (Math.hypot(x - px, y - py) / 0.6) * 1000; px = x; py = y;
      pts.push(+u.toFixed(5), +w.toFixed(5), Math.round(t), 0.5);
    }
    made.push({ tool: 'draw', s, seed: (rng() * 4294967296) >>> 0, pts });
  }
  if (!made.length) {
    if (replaced) doc.strokes.push(...replaced);
    renderAll(); syncHistory(); kit.toast('No contours found: lower Edge threshold or Min length'); return;
  }
  doc.strokes.push(...made);
  undoSt.push({ t: 'batch', auto: true, strokes: made, replaced }); redoSt = [];
  dirty = true; hideHint();
  renderAll(); syncHistory();
  kit.toast(lines.length + ' contour lines' + (made.length > lines.length ? ' + base layer' : '') + ' in ' + Math.round(performance.now() - t0) + ' ms');
}

// ───────────────────────── Spirograph: a curve made as an ordinary stroke ─────────────────────────
var spiroShow = false;   // the dashed preview shows while Spirograph settings are being changed, until the next stroke
function spiroCenter() {
  const v = kit.values;
  return v.sym !== 'none' || (v.grid && v.gridType === 'polar') ? [v.symCx, v.symCy] : [0.5, 0.5];
}
// the curve in art space (0..1 across the canvas), centred on the symmetry centre (or the canvas centre)
function spiroArtPoints() {
  const e = env(), [cx, cy] = spiroCenter(), rad = kit.get('spSize') / 100;
  return spiroCurve(spiroOpts(kit.values)).map(([x, y]) => [(cx * e.ax + x * rad) / e.ax, (cy * e.ay + y * rad) / e.ay]);
}
function spiroPreviewSVG() {
  const d = dpr(), z = view.z / d, ox = view.ox / d, oy = view.oy / d;
  const pts = spiroArtPoints(), step = Math.max(1, Math.floor(pts.length / 3000));
  let s = '';
  for (let i = 0; i < pts.length; i += step) s += (ox + pts[i][0] * doc.W * z).toFixed(1) + ',' + (oy + pts[i][1] * doc.H * z).toFixed(1) + ' ';
  return '<polyline class="km-spiro" points="' + s + '"/>';
}
function drawSpiro() {
  stopReplay(); endPoly();
  const st = newStroke();
  if (st.tool === 'erase') st.tool = 'draw';
  if (st.s.path === 'poly' || st.s.path === 'frame') st.s.path = 'chain';
  if (st.s.path === 'echo') { st.s.path = 'stamp'; delete st.origin; }
  const e = env(), pts = spiroArtPoints();
  let t = 0, px = pts[0][0] * e.ax, py = pts[0][1] * e.ay;
  for (const [u, w] of pts) {   // time stamps at a steady drawing speed, so replays trace the curve
    const x = u * e.ax, y = w * e.ay;
    t += (Math.hypot(x - px, y - py) / 0.6) * 1000; px = x; py = y;
    st.pts.push(+u.toFixed(5), +w.toFixed(5), Math.round(t), 0.5);
  }
  doc.strokes.push(st);
  undoSt.push({ t: 'add', st }); redoSt = [];
  spiroShow = false; updateGuides();
  dirty = true; hideHint();
  renderAll(); syncHistory(); syncPolyButtons();
}

// ───────────────────────── kit ─────────────────────────
// Simple and My setup: a few brushes, colors, size, symmetry, clear
const EASY_BRUSHES = [
  ['Shapes', ['circles-dots', 'circles-rings', 'circles-concentric', 'circles-bubbles', 'stars-stars', 'stars-snowflakes', 'organic-hearts', 'organic-petals', 'organic-leaves', 'polygons-shaded-cubes']],
  ['Lines and chains', ['lines-line', 'circles-pearl-chain', 'circles-slinky', 'lines-chevrons', 'organic-vines', 'webs-web', 'webs-fur']],
  ['Ornaments', ['art-deco-sunburst', 'art-deco-fans', 'art-deco-jewel-chain', 'mosaic-hex-mosaic', 'mosaic-stained-glass']],
  ['Glow', ['neon-light-trail', 'neon-glow-lines', 'neon-neon-rings', 'neon-neon-stars', 'neon-glow-dots']]
];
const EASY_PALETTES = ['Candy', 'Sunset', 'Ocean', 'Forest', 'Neon', 'Ember', 'Pastel', 'Retro', 'Berry', 'Gold', 'Galaxy', 'Ice', 'Primary', 'Desert', 'Miami Deco'];
const SOLIDS = [['White', '#f5f5f4'], ['Silver', '#94a3b8'], ['Red', '#ef4444'], ['Orange', '#f97316'], ['Gold', '#f2c46d'], ['Yellow', '#fde047'], ['Lime', '#a3e635'], ['Green', '#22c55e'],
  ['Teal', '#14b8a6'], ['Cyan', '#22d3ee'], ['Blue', '#3b82f6'], ['Purple', '#a855f7'], ['Pink', '#f472b6'], ['Brown', '#a16207']];
const EASY_SYMS = [
  ['none', 'None', ['none'], { sym: 'none' }], ['mirror', 'Mirror', ['mirror'], { sym: 'mirrorX' }], ['water', 'Reflection', ['mirrorY'], { sym: 'mirrorY' }], ['four', 'Four-way', ['four', 2], { sym: 'quad' }],
  ['k5', 'Star', ['kaleido', 5], { sym: 'kaleido', symN: 5 }], ['k6', 'Snowflake', ['kaleido', 6], { sym: 'kaleido', symN: 6 }], ['k8', 'Mandala', ['kaleido', 8], { sym: 'kaleido', symN: 8 }], ['k12', 'Fine mandala', ['kaleido', 12], { sym: 'kaleido', symN: 12 }],
  ['r5', 'Pinwheel', ['turn', 5], { sym: 'radial', symN: 5 }], ['r9', 'Swirl', ['turn', 9], { sym: 'radial', symN: 9 }], ['tiles', 'Tiles', ['tiles'], { sym: 'wallpaper', wpGroup: 'p4m', wpCell: 0.25 }], ['hex', 'Honeycomb', ['kaleido', 3], { sym: 'wallpaper', wpGroup: 'p6m', wpCell: 0.3 }]
];
const EASY_SIZE = [0.8, 40];
const COLOR_KEYS = ['cmode', 'color', 'palette', 's1', 's2', 's3', 's4', 's5', 'cycle', 'grad', 'gradLen', 'sample', 'hueJit', 'litJit'];
const setMany = (vals) => { for (const k in vals) kit.set(k, vals[k]); kit.commit(); };
const easyColor = () => { const v = kit.values; return v.cmode === 'photo' ? 'photo' : v.cmode === 'cycle' ? 'rainbow' : v.cmode === 'solid' ? (SOLIDS.some((c) => c[1] === v.color) ? v.color : 'own') : v.cmode === 'swatch' ? 'pal-' + v.palette : ''; };
bar = new DrawBar({
  version: VERSION, stage,
  photo: {
    has: () => !!photo, open: () => openFile('image'), remove() { removePhoto(); kit.toast('Photo removed. Your drawing is still there'); },
    shown: () => kit.values.photoA > 0, show(on) { setMany({ photoA: on ? 0.6 : 0 }); }
  },
  brushes: () => EASY_BRUSHES.map(([g, l]) => [g, l.map((id) => ({ key: id, name: BRUSH_BY_ID[id].name }))]), brush: () => activeBrush,
  pickBrush(id) {   // a brush keeps the colors and the symmetry you picked
    const keep = {}; for (const k of COLOR_KEYS.concat(['sym', 'symN', 'wpGroup', 'wpCell', 'wpAspect'])) keep[k] = kit.values[k];
    applyBrush(id); store.set('brushSym', false); setMany(Object.assign(keep, shows('guide') || shows('top.guide') ? {} : { guide: 'free' })); setTool('draw');
  },
  drawBrush(id, c) {
    const st = thumbStroke(BRUSH_BY_ID[id], kit), o = { bg: hexRgb(kit.values.bg), photoA: 0, pm: [1, 1, 0, 0], paste: [0, 0, 0] };
    const px = R.renderPixels(c.width, c.height, (t) => { const e = env(c.width, c.height); R.drawStamps(new StrokeGen(st, e).all(), e.S, blendOf(st), t, lensOf(st)); }, o);
    c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(px.buffer), c.width, c.height), 0, 0);
  },
  colors: () => [['Your photo', [{ key: 'photo', name: 'The colors of your photo', css: 'linear-gradient(90deg, #4a4c56, #212228)', text: 'Colors from the photo' }]], ['Color sets', [{ key: 'rainbow', name: 'Rainbow', css: 'linear-gradient(90deg, #ff5252, #ffc107, #4caf50, #29b6f6, #7e57c2)' }, ...EASY_PALETTES.map((n) => {
    const c = PALETTES.find((p) => p[0] === n)[1]; return { key: 'pal-' + n, name: n, css: 'linear-gradient(90deg, ' + c.map((x, i) => `${x} ${i * 20}% ${i * 20 + 20}%`).join(', ') + ')' }; })]],
    ['One color', SOLIDS.map(([name, c]) => ({ key: c, name, css: c }))]],
  color: easyColor,
  pickColor(k) { setMany(k === 'photo' ? { cmode: 'photo', sample: 'area' } : k === 'rainbow' ? { cmode: 'cycle', cycle: 1 } : /^pal-/.test(k) ? { cmode: 'swatch', palette: k.slice(4) } : { cmode: 'solid', color: k }); },
  ownColor: () => kit.values.color, setOwnColor(hex) { setMany({ cmode: 'solid', color: hex }); },
  size: () => { return Math.log(clamp(kit.values.size, EASY_SIZE[0], EASY_SIZE[1]) / EASY_SIZE[0]) / Math.log(EASY_SIZE[1] / EASY_SIZE[0]); },
  setSize(t) { kit.set('size', EASY_SIZE[0] * Math.pow(EASY_SIZE[1] / EASY_SIZE[0], t)); }, sizeDone() { kit.commit(); },
  sizePx: () => (kit.values.size / 100) * Math.min(doc.W, doc.H) * view.z / dpr(),
  syms: () => EASY_SYMS.map(([key, name, ic]) => ({ key, name, icon: symIcon(...ic) })),
  sym: () => { const o = EASY_SYMS.find((x) => Object.entries(x[3]).every(([k, v]) => kit.values[k] === v)); return o ? o[0] : ''; },
  pickSym(k) { store.set('brushSym', false); setMany(Object.assign({ symCx: 0.5, symCy: 0.5, wpAspect: 1 }, EASY_SYMS.find((x) => x[0] === k)[3])); },
  clear: clearDrawing,
  moved: () => !!kit && (!!kit.values.view3d || !view.fitted),
  resetView() { if (kit.values.view3d) { kit.set('view3d', false); kit.commit(); } fitView(); }   // out of the 3D view too
});
// a setup was picked: a tool without a button is put away
function shown() {
  if (!shows('tool.' + tool)) setTool('draw');
  bar.shut(); requestAnimationFrame(() => { if (view.fitted) fitView(); });
}
const onPicture = 'On the picture', TOP = 'Top bar';
const levels = {
  simple: ['top.undo', 'top.export', 'bar.photo', 'bar.brushes', 'bar.colors', 'bar.size', 'bar.sym', 'bar.clear', 'bar.view'],
  labels: { export: 'Save' },
  save: async () => {   // Simple: one press, the picture at 2880 on its longer side
    const a = doc.W / doc.H, L = Math.min(2880, R.maxSize), w = Math.round(a >= 1 ? L : L * a), h = Math.round(a >= 1 ? L / a : L);
    try { download(await renderBlob(w, h, 'image/png'), APP + '.png'); kit.toast('Saved ' + w + ' × ' + h); } catch (e) { kit.toast('Saving did not work: ' + e.message); }
  },
  items: [
    { id: 'bar.photo', label: 'Photo', group: onPicture, tip: 'A picture to draw over, in its own colors', els: [bar.btn.photo] },
    { id: 'bar.brushes', label: 'Brushes', group: onPicture, tip: '27 brushes, picked by their picture', els: [bar.btn.brushes] },
    { id: 'bar.colors', label: 'Colors', group: onPicture, tip: 'What the next strokes are drawn in', els: [bar.btn.colors] },
    { id: 'bar.size', label: 'Size', group: onPicture, tip: 'How wide the brush is', els: [bar.btn.size] },
    { id: 'bar.sym', label: 'Symmetry', group: onPicture, tip: 'How the next strokes are repeated', els: [bar.btn.sym] },
    { id: 'bar.clear', label: 'Clear', group: onPicture, tip: 'Starts over; Undo brings it back', els: [bar.btn.clear] },
    { id: 'bar.view', label: 'Reset view', group: onPicture, tip: 'Shows once you have zoomed or moved', els: [bar.btn.view] }
  ],
  note: false,   // a brush sets dozens of values: "hidden in use" would always be on
  onChange: () => { if (kit && toolBtns.draw) shown(); }
};
// the app's own buttons in the top bar
function topItem(id, label, tip, el) { levels.items.push({ id, label, group: TOP, tip, els: [el] }); }

const appApi = {
  buildPicker, setTool, randomSwatches, openFile, removePhoto, clearDrawing, saveDrawing,
  replay, recordLive, recordLoop, autoGenerate, reset3d, drawSpiro, layerOp, snapView,
  chooseAutoBrushes() { kit.openSection('brushes', true); setMarkMode(true); },
  autoBrushSummary() { const [y, n] = markCounts(null); return y + ' ✓ · ' + n + ' ✕'; }
};
let saveT = 0;
const SECTION_DEFS = sections(appApi);
kit = SnickerKit.create({
  app: APP, version: VERSION, viewer: stage, levels,
  sections: SECTION_DEFS,
  presetIn(j) {   // Presets > Load preset from file: a drawing file opens as a drawing; photo-only settings fall back without a photo
    if (j && Array.isArray(j.strokes)) { loadDrawing(j).catch((e) => kit.toast('Not a Kosmema drawing: ' + e.message)); return {}; }
    const v = Object.assign({}, (j && j.values) || j);
    if (v.cmode === 'photo' && !photo) v.cmode = 'swatch';
    if (v.canvasShape === 'photo' && !photo) delete v.canvasShape;
    return v;
  },
  actions: {
    open() { openFile('any'); },
    random() { randomizeGroups([].concat(...RANDOM_SECTIONS.map((id) => GROUPS[id])), true); },
    shelf: window.SnickerShelf ? () => $('shelfBtn').click() : null
  },
  history: {
    undo, redo,
    state: () => ({ undo: undoSt.length > 0, redo: redoSt.length > 0 })
  },
  export: {
    formats: ['png', 'jpg', 'webp'], defaults: { fmt: 'png', q: 0.92 }, maxSize: R.maxSize,
    aspect: () => doc.W / doc.H,
    source: () => [doc.W, doc.H],
    render: (w, h, mime, q) => renderBlob(w, h, mime, q),
    extra: [{ label: 'Save drawing (.json)', run: saveDrawing }]
  },
  keys: [['D / X / I / H', 'Draw · Erase · Eyedropper · Pan'], ['Delete', 'Clear the drawing (keeps the photo)'], ['Space (hold)', 'Pan while held'], ['[  ]', 'Brush size'],
    ['0', 'Fit the canvas in the view'], ['Enter', 'Close the polyline'], ['N', 'New line (polyline / echo)'], ['G', 'Snap to grid on / off'], ['L', 'Guide: free / line / arc'], ['Shift (hold)', 'Straight line, snapped to the angle step'], ['Wheel / pinch', 'Zoom; Shift+wheel or two fingers pan']],
  about: 'Every stroke lays down shapes: stamps, chains, rays, webs and mosaics, in the spirit of Deco Sketch by Ben Guerrette (benguerrette.info), which inspired this app and is honored here with his blessing. Pick a brush, draw on the paper or on a photo (Photo color turns a picture into a mosaic of shapes). Settings apply to new strokes. Export renders the strokes again at any size, so they stay sharp. Save drawing keeps the strokes so you can replay them, record the replay as a video, or re-colour them from a different photo. Created with help from Claude AI.',
  onChange(id, v) {
    if (id === 'palette') { const pal = PALETTES.find((x) => x[0] === v); if (pal) { pal[1].forEach((c, i) => kit.set('s' + (i + 1), c)); if (kit.get('cmode') === 'solid' || kit.get('cmode') === 'photo') kit.set('cmode', 'swatch'); } }
    else if (/^s[1-5]$/.test(id) && !loading && kit.get('palette') !== 'custom') { const pal = PALETTES.find((x) => x[0] === kit.get('palette')); if (pal && pal[1][+id[1] - 1] !== v) kit.set('palette', 'custom'); }
    if (id === 'canvasShape' || id === 'canvasRes') { if (!loading) rebuildCanvas(); }
    else if (id === 'bg' || id === 'bg2' || id === 'bgMode' || id === 'photoA' || id === 'grain' || id === 'mottle') requestDraw();
    else if (id === 'size' || id === 'shape') updateCursor();
    else if (id === 'path') { if (v !== 'poly') endPoly(); syncPolyButtons(); }
    else if (/^sp[A-Z]/.test(id)) { if (!loading) { spiroShow = true; updateGuides(); } }
    else if (id === 'sym' || id === 'symN' || id === 'symCx' || id === 'symCy' || id === 'symGuide' || /^wp/.test(id)) updateGuides();
    if (id === 'living' && !loading) { if (v) startLiving(); else stopLiving(); }
    if (id === 'layer') loadLayerFields();
    else if (LY_KEYS.includes(id) && !lySync) {   // edits the chosen layer's settings
      const n = +kit.get('layer') || 1;
      doc.layers[n] = Object.assign(lyOf(n), { [id]: v });
      if (id === 'lyShow' || !kit.get('view3d')) renderAll();   // 2D shows the repeats as offset copies
      dirty = true;
    }
    if (id === 'view3d') { document.body.classList.toggle('km-3d', !!v); L3.all = true; updateGuides(); hideHint(); if (v) kit.toast('3D view: draw on the dashed layer; turn the view all the way round with the hand tool, right-drag, Space-drag or two fingers (Shift-drag or a two-finger twist rolls)'); else plane3d.innerHTML = ''; }
    if (/^(d3|ly)/.test(id) || id === 'view3d') requestDraw();
    if (id === 'd2Depth' || id === 'd2Angle' || (id === 'd3Fog' && !kit.get('view3d'))) { setOblique(); renderAll(); }
    if (id === 'grid' || id === 'gridType' || id === 'gridSize' || id === 'gridSpokes' || id === 'gridShow' || id === 'symCx' || id === 'symCy') drawGridOverlay();
    if (id === 'grid' || id === 'guide') syncTopToggles();
    if (THUMB_KEYS.has(id)) { clearTimeout(thumbT); thumbT = setTimeout(queueThumbs, 250); }
    syncFields();
    clearTimeout(saveT); saveT = setTimeout(() => store.set('settings', kit.values), 400);
  }
});

installDice(SECTION_DEFS);
installResets(SECTION_DEFS);

// Settings that only matter in some cases are hidden until they do: Path settings by path, swatches by color mode,
// copy settings once there are copies, and so on. Starred copies on the view stay as they are.
var LINE_PATHS = ['chain', 'poly', 'rays', 'echo', 'web', 'radar', 'streak', 'fan', 'fur', 'speed', 'frame', 'circuit', 'flow', 'metro', 'stars', 'staff', 'molecule', 'tree'];
var BRANCH_PATHS = ['circuit', 'flow', 'metro', 'stars', 'molecule'];
var SIDES_SHAPES = ['poly', 'star', 'flower', 'gear', 'asterisk', 'blob', 'sunburst', 'fan', 'ziggurat', 'portal', 'chevrons', 'fountain', 'column', 'lattice', 'chip', 'schematic'];
var PLAIN_SHAPES = ['circle', 'square', 'poly', 'heart', 'dome', 'none'];   // no Shape detail
function shapesInUse(v) {
  const a = [v.shape];
  if (v.shape2 !== 'off') { a.push(v.shape2); if (v.shape3 !== 'off') a.push(v.shape3); }
  return a;
}
var FIELD_RULES = {
  recMbps: (v) => v.recQ === 'custom',
  // Shape
  shape3: (v) => v.shape2 !== 'off',
  seqMode: (v) => v.shape2 !== 'off',
  sides: (v) => shapesInUse(v).some((x) => SIDES_SHAPES.includes(x)),
  sp: (v) => shapesInUse(v).some((x) => !PLAIN_SHAPES.includes(x)),
  aspect: (v) => shapesInUse(v).some((x) => x !== 'none'),
  nest: (v) => v.count > 1,
  twist: (v) => v.count > 1,
  stackY: (v) => v.count > 1,
  // Recursion
  recScale: (v) => v.recDepth > 0, recTurn: (v) => v.recDepth > 0,
  recKidDepth: (v) => v.recKids > 0, recKidScale: (v) => v.recKids > 0, recKidDist: (v) => v.recKids > 0, recKidTwist: (v) => v.recKids > 0,
  treeDepth: (v) => v.path === 'tree', treeAngle: (v) => v.path === 'tree', treeRatio: (v) => v.path === 'tree', treeJit: (v) => v.path === 'tree',
  // Path
  spacing: (v) => v.path !== 'frame',
  lineW: (v) => LINE_PATHS.includes(v.path),
  reach: (v) => v.path === 'web' || v.path === 'fur',
  density: (v) => v.path === 'web' || v.path === 'fur',
  streakMode: (v) => v.path === 'streak',
  streakLen: (v) => v.path === 'streak',
  streakDir: (v) => v.path === 'streak' && v.streakMode !== 'rise',
  streakWJit: (v) => v.path === 'streak' && v.streakMode !== 'rise',
  streakCross: (v) => v.path === 'streak' && v.streakMode !== 'rise',
  fanAngle: (v) => v.path === 'fan',
  fanEdge: (v) => v.path === 'fan',
  radarRays: (v) => v.path === 'radar',
  rayW: (v) => v.path === 'radar',
  radarSnap: (v) => v.path === 'radar',
  circuitStyle: (v) => v.path === 'circuit',
  circuitBranch: (v) => BRANCH_PATHS.includes(v.path),
  // Size & angle
  shade: (v) => v.outline > 0,
  stripeGap: (v) => v.stripes > 1 || v.path === 'speed' || v.path === 'frame',
  fillA: (v) => !!v.fill,
  glowSize: (v) => v.glow > 0,
  dripLen: (v) => v.drip > 0,
  // Grid & guides (the polar grid turns round the symmetry centre)
  gridType: (v) => !!v.grid,
  gridSize: (v) => !!v.grid,
  onePerCell: (v) => !!v.grid,
  gridShow: (v) => !!v.grid,
  gridSpokes: (v) => v.grid && v.gridType === 'polar',
  gridBig: (v) => v.grid && v.gridType === 'square',
  angleSnap: (v) => v.guide !== 'circle',   // Shift draws a straight line in Free too
  arcSweep: (v) => v.guide === 'circle',
  // Dynamics
  growMs: (v) => !!v.grow,
  growStyle: (v) => !!v.grow,
  // Color
  color: (v) => v.cmode === 'solid',
  palette: (v) => v.cmode === 'swatch' || v.cmode === 'next',
  s1: (v) => v.cmode === 'swatch' || v.cmode === 'next',
  s2: (v) => v.cmode === 'swatch' || v.cmode === 'next',
  s3: (v) => v.cmode === 'swatch' || v.cmode === 'next',
  s4: (v) => v.cmode === 'swatch' || v.cmode === 'next',
  s5: (v) => v.cmode === 'swatch' || v.cmode === 'next',
  swRand: (v) => v.cmode === 'swatch' || v.cmode === 'next',
  cycle: (v) => v.cmode === 'cycle',
  grad: (v) => v.cmode === 'gradient',
  gradLen: (v) => v.cmode === 'gradient',
  sample: (v) => v.cmode === 'photo',
  lensAmt: (v) => v.lens !== 'off',
  // Symmetry
  symN: (v) => v.sym === 'radial' || v.sym === 'kaleido',
  wpGroup: (v) => v.sym === 'wallpaper',
  wpCell: (v) => v.sym === 'wallpaper',
  wpFit: (v) => v.sym === 'wallpaper',
  wpAspect: (v) => v.sym === 'wallpaper' && WP_RECT.includes(v.wpGroup),
  liveSpin: (v) => !!v.living, livePulse: (v) => !!v.living, liveTwinkle: (v) => !!v.living, liveHue: (v) => !!v.living,
  liveSpeed: (v) => !!v.living, liveVary: (v) => !!v.living, liveLoop: (v) => !!v.living,
  depthHeight: (v) => v.depthMode !== 'flat' || v.depthSlices > 1, depthShrink: (v) => v.depthSlices > 1, depthTwist: (v) => v.depthSlices > 1,
  depthShade: (v) => v.depthSlices > 1, depthWaves: (v) => v.depthMode === 'wave', depthJit: (v) => v.depthSlices > 1 || v.depthMode === 'scatter',
  lyDepth: (v) => v.lyRepeat > 0, lyScale: (v) => v.lyRepeat > 0, lyTwist: (v) => v.lyRepeat > 0, lyFade: (v) => v.lyRepeat > 0,
  d3Face: (v) => !!v.view3d, d3Gap: (v) => !!v.view3d, d3Yaw: (v) => !!v.view3d, d3Pitch: (v) => !!v.view3d, d3Roll: (v) => !!v.view3d, d3Fov: (v) => !!v.view3d, d3Zoom: (v) => !!v.view3d,
  d3Fog: (v) => !!v.view3d || v.lyRepeat > 0, d3Sway: (v) => !!v.view3d, d3SwaySpeed: (v) => !!v.view3d && v.d3Sway > 0, d3Reset: (v) => !!v.view3d,
  symCx: (v) => v.sym !== 'none' || (v.grid && v.gridType === 'polar'),
  symCy: (v) => v.sym !== 'none' || (v.grid && v.gridType === 'polar'),
  symCenter: (v) => v.sym !== 'none' || (v.grid && v.gridType === 'polar'),
  symGuide: (v) => v.sym !== 'none',
  // Auto
  autoChoose: (v) => v.autoBrush === 'picked',
  autoEdge: (v) => v.autoFollow === 'edges',
  spRing: (v) => v.spType !== 'rose', spWheel: (v) => v.spType !== 'rose', spPen: (v) => v.spType !== 'rose',
  spPetals: (v) => v.spType === 'rose', spPetalDiv: (v) => v.spType === 'rose',
  // Canvas
  bg2: (v) => v.bgMode !== 'solid'
};
// the Shape menus are long: sort their options into labelled groups (Basic, Art Deco, Electronics, ...)
function groupShapeMenus() {
  for (const id of ['shape', 'shape2', 'shape3']) {
    for (const sel of document.querySelectorAll('[data-id="' + id + '"] select.sk-sel')) {
      if (sel.querySelector('optgroup')) continue;
      const off = id === 'shape' ? 0 : 1, opts = [...sel.options];
      const groups = SHAPE_GROUPS.map((g) => { const og = document.createElement('optgroup'); og.label = g[0]; return og; });
      const other = document.createElement('optgroup'); other.label = 'Other';
      opts.forEach((o, i) => {
        if (i < off) return;
        const sh = SHAPES[i - off];
        if (!sh) return;
        const gi = SHAPE_GROUPS.findIndex((g) => sh[2] >= g[1] && sh[2] <= g[2]);
        (gi >= 0 ? groups[gi] : other).appendChild(o);
      });
      for (const og of groups.concat(other)) if (og.children.length) sel.appendChild(og);
    }
  }
}
var fieldCells = {}, fieldShown = '';
function syncFields() {
  if (!FIELD_RULES || !kit) return;   // before setup finishes
  groupShapeMenus();
  const v = kit.values, flags = {};
  let key = '';
  for (const id in FIELD_RULES) { flags[id] = !!FIELD_RULES[id](v); key += flags[id] ? '1' : '0'; }
  if (key === fieldShown) return;
  fieldShown = key;
  for (const id in flags) {
    let cells = fieldCells[id];
    if (!cells || !cells.length || !cells[0].isConnected) {
      cells = fieldCells[id] = [...document.querySelectorAll('.sk-pal-body [data-id="' + id + '"], .sk-sec [data-id="' + id + '"]')];
    }
    for (const c of cells) c.hidden = !flags[id];
  }
  // a group heading with nothing left to show under it hides too
  document.querySelectorAll('.sk-pal-body > .sk-grid > .sk-grp, .sk-sec > .sk-grid > .sk-grp').forEach((h) => {
    let any = false;
    for (let n = h.nextElementSibling; n && !n.classList.contains('sk-grp'); n = n.nextElementSibling) if (!n.hidden) { any = true; break; }
    h.hidden = !any;
  });
}
syncFields();
if (kit.get('living')) startLiving();
loadLayerFields();
document.body.classList.toggle('km-3d', !!kit.get('view3d'));
setOblique(); renderAll();

for (const [id, label, tip, icon] of TOOL_DEFS) {
  const b = document.createElement('button');
  b.type = 'button'; b.title = tip; b.innerHTML = icon; b.setAttribute('aria-label', label);
  b.classList.add('sk-icon-only', 'km-tool', 'km-' + id);
  b.addEventListener('click', () => setTool(id));
  kit.addTop(b); toolBtns[id] = b; topItem('tool.' + id, { draw: 'Draw', erase: 'Eraser', pick: 'Eyedropper', pan: 'Hand' }[id], tip, b);
}
{
  const fit = document.createElement('button');
  fit.type = 'button'; fit.title = 'Fit the canvas in the view (0)';
  fit.innerHTML = SnickerKit.icon('crop'); fit.setAttribute('aria-label', 'Fit'); fit.classList.add('sk-icon-only');
  fit.addEventListener('click', fitView);
  kit.addTop(fit); topItem('top.fit', 'Fit', 'The whole canvas in view', fit);
  const clr = document.createElement('button');
  clr.type = 'button'; clr.title = 'Clear the drawing and keep the photo (Delete). Undo brings it back.';
  clr.innerHTML = SVG('<path d="M2.5 4.5h11M6 4.5V2.5h4v2M4 4.5l.8 9h6.4l.8-9M6.8 7v4.5M9.2 7v4.5"/>') + '<span>Clear</span>';
  clr.addEventListener('click', clearDrawing);
  kit.addTop(clr); topItem('top.clear', 'Clear', 'The same as on the picture', clr);
  gridBtn = document.createElement('button');
  gridBtn.type = 'button'; gridBtn.title = 'Snap to grid on / off (G). Grid type and size: Grid & guides';
  gridBtn.innerHTML = SnickerKit.icon('tidy'); gridBtn.setAttribute('aria-label', 'Grid'); gridBtn.classList.add('sk-icon-only');
  gridBtn.addEventListener('click', () => { kit.set('grid', !kit.get('grid')); kit.commit(); });
  kit.addTop(gridBtn); topItem('top.grid', 'Snap to grid', 'Lines shapes up on a grid', gridBtn);
  guideBtn = document.createElement('button');
  guideBtn.type = 'button'; guideBtn.title = 'Stroke guide: Free / Straight line / Circle or arc (L). Hold Shift for a straight line.';
  guideBtn.addEventListener('click', cycleGuide);
  kit.addTop(guideBtn); topItem('top.guide', 'Stroke guide', 'Free, straight line or arc', guideBtn);
  polyClose = document.createElement('button');
  polyClose.type = 'button'; polyClose.title = 'Close the polyline back to its first point (Enter)';
  polyClose.innerHTML = SnickerKit.icon('shape') + '<span>Close shape</span>';
  polyClose.addEventListener('click', closePoly);
  kit.addTop(polyClose); topItem('top.close', 'Close shape', 'For polyline brushes', polyClose);
  polyNew = document.createElement('button');
  polyNew.type = 'button'; polyNew.title = 'Start a new line: the next polyline or echo stroke starts fresh (N)';
  polyNew.innerHTML = SnickerKit.icon('dot') + '<span>New line</span>';
  polyNew.addEventListener('click', endPoly);
  kit.addTop(polyNew); topItem('top.newline', 'New line', 'For polyline and echo brushes', polyNew);
}

// restore the last settings (or start from the default brush)
const saved = store.get('settings', null);
loading = true;
if (saved && typeof saved === 'object') {
  const vals = {};
  for (const key in saved) if (key in kit.values) vals[key] = saved[key];
  if (vals.cmode === 'photo') vals.cmode = 'swatch';   // the photo itself isn't kept between visits
  kit.setAll(vals, { nocommit: true });
} else applyBrush(DEFAULT_BRUSH);
loading = false;
kit.commit();
setTool('draw');
kit.setLevel(kit.level);   // now that the top-bar buttons are in the list
syncPolyButtons();
syncTopToggles();
rebuildCanvas();
resize();
syncHistory();

// keys
const keyTool = (t) => { if (shows('tool.' + t)) setTool(t); };
document.addEventListener('keydown', (e) => {
  const t = e.target;
  if (t && (t.tagName === 'INPUT' && !/^(range|checkbox|button|color)$/.test(t.type) || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key;
  if (k === ' ') { if (!spaceDown) { spaceDown = true; cv.dataset.space = '1'; } if (t === document.body || stage.contains(t)) e.preventDefault(); return; }
  if (k === 'd' || k === 'D') keyTool('draw');
  else if (k === 'x' || k === 'X') keyTool('erase');
  else if (k === 'i' || k === 'I') keyTool('pick');
  else if (k === 'h' || k === 'H') keyTool('pan');
  else if (k === '0') fitView();
  else if (k === '[') { kit.set('size', kit.get('size') / 1.15); kit.commit(); }
  else if (k === ']') { kit.set('size', kit.get('size') * 1.15); kit.commit(); }
  else if (k === 'Enter' && curPoly) { if (t && t.tagName === 'BUTTON') return; e.preventDefault(); closePoly(); }
  else if (k === 'n' || k === 'N') { endPoly(); kit.toast('New line'); }
  else if (k === 'g' || k === 'G') { if (!shows('top.grid') && !shows('grid')) return; kit.set('grid', !kit.get('grid')); kit.commit(); kit.toast('Snap to grid ' + (kit.get('grid') ? 'on' : 'off')); }
  else if (k === 'l' || k === 'L') { if (shows('guide') || shows('top.guide')) cycleGuide(); }
  else if (k === 'Delete' || k === 'Backspace') { e.preventDefault(); clearDrawing(); }
});
document.addEventListener('keyup', (e) => { if (e.key === ' ') { spaceDown = false; delete cv.dataset.space; } });
window.addEventListener('blur', () => { spaceDown = false; delete cv.dataset.space; });

// hint
const coarse = matchMedia('(pointer: coarse)').matches;
hintEl.innerHTML = coarse
  ? '<b>Draw with one finger</b><span>pinch to zoom · two fingers pan · open a photo to sketch over it</span>'
  : '<b>Draw anywhere</b><span>drop or paste a photo to sketch over it · wheel zooms · Space+drag pans</span>';
function hideHint() { hintEl.classList.add('gone'); }
if (doc.strokes.length) hideHint();

// shared shelf (snicker02.github.io/shared/bridge.js)
if (window.SnickerShelf) {
  window.SnickerShelf.mount({
    app: APP,
    button: $('shelfBtn'),
    onImage: (file) => loadPhoto(file),
    getImage: () => renderBlob(doc.W, doc.H, 'image/png')
  });
}

// video support note in the Replay palette's search keys / help
const sup = recordingSupport();
if (!sup.mp4 && !sup.webm) console.info('Kosmema: this browser cannot record video.');

// test hook
window.__kit = kit;
window.__km = { kit, bar, doc, view, R, env, renderAll, debug3d: (nx, ny) => { const H = layerH(cam3d(cv.width, cv.height, false)), u = nx * 2 - 1, v = 1 - ny * 2, x = u * H[0][0] + v * H[1][0] + H[2][0], y = u * H[0][1] + v * H[1][1] + H[2][1], w = u * H[0][2] + v * H[1][2] + H[2][2], d = dpr(); return [((x / w + 1) / 2) * cv.width / d, ((1 - y / w) / 2) * cv.height / d]; }, applyBrush, renderBlob, get photo() { return photo; }, undo, redo, setTool, replay, stopReplay, loadDrawing, recordLoop, app: appApi };
