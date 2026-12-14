// Kosmema — turns a stroke (points + the settings it was drawn with + a seed) into stamps.
// Everything is deterministic: the same stroke always gives the same stamps, so strokes can be
// re-rendered at any size, replayed, or re-coloured from a different photo.
// Stroke extras: origin (echo rays start there), ci (swatch index for 'next' colour), poly / closed.
// Units: "su" = fraction of the canvas's short side; x runs 0..ax, y 0..ay.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)
import { mulberry32, hexRgb, rgbHsl, hslRgb, clamp, SHAPE_ID, SHAPE_MIX, wallpaperOps, WP_RECT } from './util.js';

const TAU = Math.PI * 2;
const MAX_PER_SEGMENT = 4000;
const SCHEM_MIX = [35, 35, 35, 36, 36, 37, 38, 39, 40, 41, 42, 42, 43, 44, 45];   // Schematic (mixed) in drawings made before 2.9 (kept so they replay the same)
const GATE_2IN = [55, 56, 58, 59, 60];   // logic gates whose wire goes to the upper of two inputs
const ATOMS = [117, 117, 117, 118, 118, 119, 120, 121];

function symmetry(s, ax, ay) {
  const cx = s.symCx * ax, cy = s.symCy * ay;
  const T = (th, m) => ({ c: Math.cos(th), s: Math.sin(th), th, m });
  const n = Math.max(1, Math.round(s.symN || 1));
  let list;
  switch (s.sym) {
    case 'mirrorX': list = [T(0, false), T(0, true)]; break;
    case 'mirrorY': list = [T(0, false), T(Math.PI, true)]; break;
    case 'quad': list = [T(0, false), T(0, true), T(Math.PI, true), T(Math.PI, false)]; break;
    case 'radial': list = []; for (let k = 0; k < n; k++) list.push(T(TAU * k / n, false)); break;
    case 'kaleido': list = []; for (let k = 0; k < n; k++) { list.push(T(TAU * k / n, false)); list.push(T(TAU * k / n, true)); } break;
    case 'wallpaper': return recursed(s, wallpaper(s, ax, ay, cx, cy));
    default: list = [T(0, false)];
  }
  return recursed(s, { cx, cy, list });
}

// Recursion > Shrinking copies: every symmetry copy again, smaller and turned, n times toward the centre (Droste spiral)
function recursed(s, sym) {
  const n = Math.max(0, Math.round(s.recDepth || 0));
  if (!n) return sym;
  const sc = s.recScale || 0.8, tu = ((s.recTurn || 0) * Math.PI) / 180, out = [];
  for (let k = 0; k <= n && out.length < 12000; k++) {
    const kk = Math.pow(sc, k), ka = k * tu, c = Math.cos(ka), si = Math.sin(ka);
    for (const T of sym.list) out.push(Object.assign({}, T, { kk, ka, kc: c, ks: si }));
  }
  sym.list = out;
  return sym;
}

// wallpaper symmetry: every point operation of the group, repeated over the lattice cells that cover the canvas
// (2 cells of margin, since a turned copy can land a cell away). Fit cells: whole cells across the canvas = seamless tile.
export function wallpaperLattice(s, ax, ay) {
  let L = Math.max(0.02, s.wpCell || 0.25), asp = s.wpAspect || 1;
  const g = s.wpGroup || 'p4m';
  if (s.wpFit) {
    L = ax / Math.max(1, Math.round(ax / L));
    if (WP_RECT.includes(g)) asp = ay / Math.max(1, Math.round(ay / (L * asp))) / L;
  }
  return wallpaperOps(g, L, asp);
}
function wallpaper(s, ax, ay, cx, cy) {
  const W = wallpaperLattice(s, ax, ay), a = W.a, b = W.b;
  const list = [];
  const j0 = Math.floor(-cy / b[1]) - 2, j1 = Math.ceil((ay - cy) / b[1]) + 2;
  for (let j = j0; j <= j1; j++) {
    const i0 = Math.floor((-cx - j * b[0]) / a[0]) - 2, i1 = Math.ceil((ax - cx - j * b[0]) / a[0]) + 2;
    for (let i = i0; i <= i1; i++) {
      const tx = i * a[0] + j * b[0], ty = j * b[1];
      for (const o of W.ops) list.push({ c: Math.cos(o.th), s: Math.sin(o.th), th: o.th, m: o.m, tx: tx + o.ox, ty: ty + o.oy });
      if (list.length > 9000) break;
    }
  }
  return { cx, cy, list, wall: W };
}

// rectangle outline with two-step (setback) corners, as a closed list of points
function steppedRect(x0, y0, x1, y1, c) {
  const c1 = c, c2 = c / 2;
  const corner = (cx, cy, sx, sy) => [[cx, cy + sy * c1], [cx + sx * c2, cy + sy * c1], [cx + sx * c2, cy + sy * c2], [cx + sx * c1, cy + sy * c2], [cx + sx * c1, cy]];
  return [].concat(corner(x0, y0, 1, 1), corner(x1, y0, -1, 1).reverse(), corner(x1, y1, -1, -1), corner(x0, y1, 1, -1).reverse());
}

export class StrokeGen {
  constructor(stroke, env) {
    this.st = stroke;
    this.s = stroke.s;
    this.env = env;
    this.rng = mulberry32(stroke.seed);
    this.erase = stroke.tool === 'erase';
    this.i = 0;
    this.prev = null;
    this.acc = 0;
    this.dist = 0;
    this.speed = 0;
    this.dir = 0;
    this.centers = [];
    this.first = null;
    this.vi = 0;
    this.prevAng = null;
    this.glowR = (stroke.s.glow > 0 ? (stroke.s.glowSize || 1.5) : 0) / 100;
    this.fz = null;
    this.origin = stroke.origin ? [stroke.origin[0] * env.ax, stroke.origin[1] * env.ay] : null;
    this.cells = new Set();
    const s = this.s;
    this.path = stroke.poly ? 'poly' : s.path;
    this.shapeId = SHAPE_ID[s.shape] != null ? SHAPE_ID[s.shape] : 0;
    // shape sequence: the main shape plus Shape 2 / Shape 3, in order or at random ('none' leaves a gap)
    this.seq = [this.shapeId].concat([s.shape2, s.shape3].filter((v) => v && v !== 'off').map((v) => (SHAPE_ID[v] != null ? SHAPE_ID[v] : -1)));
    this.sn = 0;
    this.sym = symmetry(s, env.ax, env.ay);
    this.col0 = hexRgb(s.color);
    this.hsl0 = rgbHsl(this.col0);
    this.sw = [s.s1, s.s2, s.s3, s.s4, s.s5].map(hexRgb);
    this.lut = s.cmode === 'gradient' ? env.gradLut(s.grad) : null;
  }

  count() { return this.st.pts.length >> 2; }
  done() { return this.i >= this.count(); }
  all() { return this.feed(this.count()); }
  feed(upto) {
    const out = { segs: [], shapes: [] };
    upto = Math.min(upto, this.count());
    while (this.i < upto) this._point(this.i++, out);
    if (!this.st.live && !this.tipped && this.i >= this.count() && this.count()) { this.tipped = true; this._fanTip(out); }
    return out.segs.length ? out.segs.concat(out.shapes) : out.shapes;
  }

  _point(i, out) {
    const P = this.st.pts, env = this.env;
    let x = P[i * 4] * env.ax, y = P[i * 4 + 1] * env.ay;
    const t = P[i * 4 + 2], pr = P[i * 4 + 3];
    if (this.path === 'poly') {
      this.vi = i;
      if (this.prev) {
        const dx = x - this.prev[0], dy = y - this.prev[1];
        if (dx || dy) this.dir = Math.atan2(dy, dx);
        this.dist += Math.hypot(dx, dy);
      }
      const closing = this.st.closed && i === this.count() - 1 && i > 0;
      this._stamp(x, y, pr, this.dist, out, closing);
      this.prev = [x, y, t];
      return;
    }
    if (this.path === 'frame') {   // a stepped Deco frame from the first point to the last; made once, at the end
      if (i === this.count() - 1) this._frame(out);
      return;
    }
    if (this.path === 'frieze') {  // a straight band: locked to the first clear direction, forward only
      if (!this.fz) this.fz = { x0: x, y0: y, axis: null, sign: 1, far: 0 };
      else {
        const F = this.fz;
        if (!F.axis) {
          const dx = x - F.x0, dy = y - F.y0;
          if (Math.hypot(dx, dy) < 0.02) return;   // wait for a clear direction
          F.axis = Math.abs(dx) >= Math.abs(dy) ? 'h' : 'v';
          F.sign = (F.axis === 'h' ? dx : dy) >= 0 ? 1 : -1;
        }
        const sd = (F.axis === 'h' ? x - F.x0 : y - F.y0) * F.sign;
        if (sd <= F.far) return;
        F.far = sd;
        if (F.axis === 'h') { x = F.x0 + sd * F.sign; y = F.y0; } else { y = F.y0 + sd * F.sign; x = F.x0; }
      }
    }
    if (!this.prev) {
      this.prev = [x, y, t];
      this._stamp(x, y, pr, 0, out, false);
      return;
    }
    const px = this.prev[0], py = this.prev[1];
    const dx = x - px, dy = y - py, d = Math.hypot(dx, dy);
    const dt = Math.max(1, t - this.prev[2]);
    const v = d / (dt / 1000);
    this.speed = this.speed ? this.speed * 0.7 + v * 0.3 : v;
    this.prev = [x, y, t];
    if (d < 1e-7) return;
    this.dir = Math.atan2(dy, dx);
    this.hasDir = true;
    const s = this.s;
    const spd01 = 1 - Math.exp(-this.speed / 1.2);
    const diam = (s.size / 100) * Math.pow(2, s.spdSize * (2 * spd01 - 1));
    const gap = Math.max(0.0008, (s.spacing / 100) * diam);
    let along = gap - this.acc, n = 0;
    while (along <= d && n < MAX_PER_SEGMENT) {
      const f = along / d;
      this._stamp(px + dx * f, py + dy * f, pr, this.dist + along, out, false);
      along += gap; n++;
    }
    if (n >= MAX_PER_SEGMENT) along = d + gap;
    this.acc = d - (along - gap);
    this.dist += d;
  }

  _base(r, dist, alpha) {
    const s = this.s, R = this.rng;
    return {
      dist, r,
      hj: s.hueJit ? (R() * 2 - 1) * s.hueJit : 0,
      lj: s.litJit ? (R() * 2 - 1) * s.litJit : 0,
      sw: Math.floor(R() * 5),
      a: clamp(alpha, 0, 1)
    };
  }

  _stamp(x, y, pr, dist, out, noShape) {
    const s = this.s, R = this.rng;
    const spd01 = 1 - Math.exp(-this.speed / 1.2);
    const sm = (k) => (k ? Math.pow(2, k * (2 * spd01 - 1)) : 1);
    let r = (s.size / 200) * sm(s.spdSize);
    if (s.sizeJit) r *= Math.max(0.05, 1 + s.sizeJit * (R() * 2 - 1));
    if (s.pressure && pr > 0 && pr !== 0.5) r *= 0.25 + 1.5 * pr;
    let rot = (s.angle * Math.PI) / 180;
    if (s.follow) rot += this.dir;
    if (s.randAngle) rot += R() * TAU;
    else if (s.angleJit) rot += s.angleJit * (R() * 2 - 1) * Math.PI;
    if (s.angleStep > 0) { const st = (s.angleStep * Math.PI) / 180; rot = Math.round(rot / st) * st; }   // e.g. 60° = isometric
    if (s.scatter) {
      const a = R() * TAU, m = Math.sqrt(R()) * s.scatter * (s.size / 100);
      x += Math.cos(a) * m; y += Math.sin(a) * m;
    }
    if (s.grid) {
      const g = this._snap(x, y, s);
      if (!g) return;          // that cell already has a stamp from this stroke
      x = g[0]; y = g[1]; rot += g[2]; if (g[3]) r += g[3];
    }
    if (this.path === 'circuit') {   // parts lie along the wire, turned in 90° steps
      const q = Math.PI / 2;
      rot = Math.round((this.dir + (s.angle * Math.PI) / 180) / q) * q;
    }
    // shapes added in 2.9 pick their (mixed) member before the wiring, so wires can meet the right lead
    const early = this.shapeId >= 47 || this.seq.some((v) => v >= 47);
    let sidE = early ? this._pickSid() : null;
    const bx = x, by = y;
    let staffBar = false;
    if (this.path === 'flow') rot = (s.angle * Math.PI) / 180;   // flowchart boxes stay upright
    if (this.path === 'staff') {   // notes stand across the staff; the head moves up/down in half-gap steps
      rot = this.dir + (s.angle * Math.PI) / 180;
      this.stN = (this.stN || 0) + 1;
      if (this.stN === 1) sidE = 96;                       // a treble clef starts each staff
      else if ((this.stN - 1) % 5 === 0) staffBar = true;  // a bar line every four notes
      else {
        const step = Math.floor(R() * 9) - 4;
        x += Math.sin(rot) * step * r * 0.25; y -= Math.cos(rot) * step * r * 0.25;
      }
    }
    const base = this._base(r, dist, s.opacity * Math.min(1, sm(s.spdAlpha)));
    const wm = sm(s.spdWidth);
    let dots = null;
    const extra = [];   // more shapes from the path (atom letters, interchange rings)
    const lw = (Math.max(0, s.lineW) / 1000) * wm;

    // connecting lines, in base space
    const segs = [];
    const last = this.centers.length ? this.centers[this.centers.length - 1] : null;
    const path = this.path === 'poly' ? 'chain' : this.path;
    if (lw > 0) {
      if (path === 'chain' && last) segs.push([last[0], last[1], x, y, 1]);
      else if (path === 'rays' && this.first) segs.push([this.first[0], this.first[1], x, y, 1]);
      else if (path === 'echo') { const o = this.origin || this.first; if (o) segs.push([o[0], o[1], x, y, 1]); }
      else if (path === 'streak' && s.streakMode === 'rise') {   // needles rising straight up the canvas from the stamp
        const sz = s.size / 100, L = sz * (s.streakLen || 8) * (0.12 + R() * R() * 0.9);
        segs.push([x, y, x, y - L, 1, 0.4 + R() * 2.2]);
      }
      else if (path === 'streak' && (this.hasDir || (s.streakDir && s.streakDir !== 'follow'))) {
        // long lines / ladder boxes along the stroke (+ angle), at one fixed angle, or at random angles
        // (Angle step snaps them, e.g. 45° scaffolding); sometimes a second one across
        const sz = s.size / 100;
        let ang = s.streakDir === 'fixed' ? (s.angle * Math.PI) / 180
          : s.streakDir === 'random' ? R() * TAU + (s.angle * Math.PI) / 180 : this.dir + (s.angle * Math.PI) / 180;
        if (s.angleStep > 0) { const st = (s.angleStep * Math.PI) / 180; ang = Math.round(ang / st) * st; }
        const one = (a0) => {
          const dx = Math.cos(a0), dy = Math.sin(a0), nx = -dy, ny = dx;
          const L = sz * (s.streakLen || 8) * (0.3 + R() * 0.7), off = (R() - 0.5) * L * 0.7;
          const cx = x + dx * off, cy = y + dy * off;
          if (s.streakMode === 'ladder') {
            const w = sz * (0.45 + R() * 0.75), hw = w / 2, hl = L / 2;
            const P = (u, v) => [cx + dx * u + nx * v, cy + dy * u + ny * v];
            const c = [P(-hl, -hw), P(hl, -hw), P(hl, hw), P(-hl, hw)];
            for (let k = 0; k < 4; k++) segs.push([c[k][0], c[k][1], c[(k + 1) % 4][0], c[(k + 1) % 4][1], 1]);
            const cells = Math.min(60, Math.floor(L / w));
            for (let k = 1; k < cells; k++) {   // dividers: square cells
              const u = -hl + (L * k) / cells, a = P(u, -hw), b = P(u, hw);
              segs.push([a[0], a[1], b[0], b[1], 0.9]);
            }
          } else {
            const wj = s.streakWJit || 0;
            segs.push([cx - dx * L / 2, cy - dy * L / 2, cx + dx * L / 2, cy + dy * L / 2, 1, wj > 0 ? Math.max(0.12, Math.pow(4, (R() * 2 - 1) * wj * 1.3)) : 0.5 + R()]);
          }
        };
        one(ang);
        if (R() < (s.streakCross || 0)) one(ang + Math.PI / 2);
      }
      else if (path === 'circuit') {   // wires from the last part's out lead to this part's in lead (+ branches)
        const asp = s.aspect || 1, ex = Math.cos(rot) * r * asp, ey = Math.sin(rot) * r * asp;
        const gi = sidE !== null && GATE_2IN.includes(sidE) ? 0.35 * r : 0;   // two-input gates: wire to the upper input
        const inL = [x - ex + Math.sin(rot) * gi, y - ey - Math.cos(rot) * gi], outL = [x + ex, y + ey], horiz = Math.abs(ex) >= Math.abs(ey);
        const pcb = s.circuitStyle === 'pcb';
        if (!this.cNodes) this.cNodes = [];
        dots = [];
        if (this.cOut) this._route(this.cOut, inL, this.cHoriz, pcb, segs);
        if (s.circuitBranch > 0 && R() < s.circuitBranch) {   // tie this part to a nearby earlier node (a wire or a lead)
          const lim = this.cNodes.length - 3;
          let best = null, bd = Infinity;
          for (let k = Math.max(0, lim - 300); k < lim; k++) {
            const q = this.cNodes[k], dd = (q[0] - outL[0]) ** 2 + (q[1] - outL[1]) ** 2;
            if (dd < bd && dd > r * r) { bd = dd; best = q; }
          }
          if (best && bd < (r * 14) ** 2) { this._route(outL, best, horiz, pcb, segs); dots.push(best, outL); }
        }
        this.cNodes.push(inL, outL);
        this.cOut = outL; this.cHoriz = horiz;
        if (pcb) dots.push(inL, outL);
      }
      else if (path === 'flow') {   // flowchart: right-angle arrows from box to box (+ branches back to earlier boxes)
        const node = [x, y, r * (s.aspect || 1) * 0.95, r * 0.6];
        if (!this.fNodes) this.fNodes = [];
        if (this.fLast) this._arrow(this.fLast, node, r, segs);
        if (s.circuitBranch > 0 && this.fNodes.length > 2 && R() < s.circuitBranch) {
          const q = this.fNodes[Math.floor(R() * (this.fNodes.length - 1))];
          if (Math.hypot(q[0] - x, q[1] - y) < r * 12) this._arrow(q, node, r, segs);
        }
        this.fNodes.push(node); this.fLast = node;
      }
      else if (path === 'metro') {   // subway map: lines at 0° / 45° / 90° between stations, interchange rings
        if (last) this._route(last, [x, y], true, true, segs);
        if (s.circuitBranch > 0 && R() < s.circuitBranch * 0.5) extra.push([x, y, r * 1.55, 0, 0]);
      }
      else if (path === 'stars') {   // constellation: thin lines star to star, stopping short of each star
        const link = (a, ar, wt) => {
          const dx = x - a[0], dy = y - a[1], L = Math.hypot(dx, dy), ga = ar * 1.5, gb = r * 1.5;
          if (L > ga + gb) segs.push([a[0] + (dx / L) * ga, a[1] + (dy / L) * ga, x - (dx / L) * gb, y - (dy / L) * gb, wt]);
        };
        if (last) link(last, this.lastR || r, 1);
        if (s.circuitBranch > 0 && this.centers.length > 3 && R() < s.circuitBranch) {
          const k = Math.floor(R() * (this.centers.length - 2)), q = this.centers[k];
          if (Math.hypot(q[0] - x, q[1] - y) < r * 16) link(q, r, 0.8);
        }
      }
      else if (path === 'staff') {   // music: five staff lines along the stroke
        const g = r * 0.5, ux = Math.sin(rot), uy = -Math.cos(rot), p0 = this.stPrev;
        if (p0) for (let i = -2; i <= 2; i++) segs.push([p0[0] + p0[2] * g * i, p0[1] + p0[3] * g * i, bx + ux * g * i, by + uy * g * i, 0.7]);
        if (staffBar) segs.push([bx + ux * g * 2, by + uy * g * 2, bx - ux * g * 2, by - uy * g * 2, 0.9]);
        this.stPrev = [bx, by, ux, uy];
      }
      else if (path === 'molecule') this._molecule(x, y, r, segs, extra);
      else if (path === 'tree') {   // fractal tree: a trunk up the stamp's "up", splitting in two again and again
        const depth = Math.max(1, Math.min(10, Math.round(s.treeDepth || 6))), th = ((s.treeAngle || 25) * Math.PI) / 180;
        const ratio = s.treeRatio || 0.72, jit = s.treeJit || 0, tipR = r * Math.pow(ratio, depth) * 2.2;
        const grow = (px, py, a, len, lvl) => {
          const qx = px + Math.cos(a) * len, qy = py + Math.sin(a) * len;
          segs.push([px, py, qx, qy, 1, Math.pow(0.72, lvl) * 1.6]);
          if (lvl + 1 >= depth) { if (sidE !== -1) extra.push([qx, qy, tipR, a + Math.PI / 2, null]); return; }
          const w1 = jit ? (R() * 2 - 1) * jit * th : 0, w2 = jit ? (R() * 2 - 1) * jit * th : 0;
          const l1 = len * ratio * (jit ? 1 + (R() - 0.5) * jit * 0.5 : 1), l2 = len * ratio * (jit ? 1 + (R() - 0.5) * jit * 0.5 : 1);
          grow(qx, qy, a - th + w1, l1, lvl + 1);
          grow(qx, qy, a + th + w2, l2, lvl + 1);
        };
        grow(x, y, rot - Math.PI / 2, r * 2, 0);
      }
      else if (path === 'fan' && this.first) {   // radial arcs: an arc round the stroke's start, spanning Fan angle, plus its two edges
        // (Fan edge 'straight': a straight base instead of the arc, so the stroke leaves nested triangles)
        this._fanSegs(this.first[0], this.first[1], x, y, s.fanEdge === 'straight' ? 'straight' : 'arc', segs);
      }
      else if (path === 'radar' && this.first) {   // rays from the stroke's start + arcs around it between stamps
        const cx = this.first[0], cy = this.first[1];
        let rr = Math.hypot(x - cx, y - cy);
        const ang = Math.atan2(y - cy, x - cx);
        if (rr > 1e-5) {
          if (s.radarSnap > 0) {   // rings at a fixed spacing
            const st = s.radarSnap / 100;
            rr = Math.max(st, Math.round(rr / st) * st);
            x = cx + Math.cos(ang) * rr; y = cy + Math.sin(ang) * rr;
          }
          // each ray also closes an arc swept from the previous ray's angle at the current radius,
          // so fewer rays give longer arcs (unwrapped angle: arcs can sweep past a full turn's worth of drag)
          if (this.prevAng == null) { this.prevAng = ang; this.sweep = ang; }
          let da = ang - this.prevAng;
          if (da > Math.PI) da -= Math.PI * 2; else if (da < -Math.PI) da += Math.PI * 2;
          this.sweepNow = (this.sweepNow == null ? ang : this.sweepNow) + da;
          this.prevAng = ang;
          if (R() < s.radarRays) {
            segs.push([cx, cy, x, y, 1, (s.rayW || 1) * (0.45 + R() * 1.1)]);
            const a0 = this.sweep, span = Math.max(-Math.PI * 2, Math.min(Math.PI * 2, this.sweepNow - a0));
            const n = Math.min(500, Math.ceil((Math.abs(span) * rr) / 0.004));
            let px = cx + Math.cos(a0) * rr, py = cy + Math.sin(a0) * rr;
            for (let i = 1; i <= n; i++) {
              const t = a0 + (span * i) / n, qx = cx + Math.cos(t) * rr, qy = cy + Math.sin(t) * rr;
              segs.push([px, py, qx, qy, 1]);
              px = qx; py = qy;
            }
            this.sweep = this.sweepNow;
          }
        }
      }
      else if (path === 'speed' && last) {   // Streamline Moderne speed lines: parallel strands
        const dx = x - last[0], dy = y - last[1], L = Math.hypot(dx, dy) || 1;
        const nx = -dy / L, ny = dx / L, m = Math.max(1, Math.round(s.stripes || 1));
        const g = Math.max(lw * 2.5, (s.size / 100) * 0.3) * (s.stripeGap || 1);
        for (let k = 0; k < m; k++) {
          const o = (k - (m - 1) / 2) * g;
          segs.push([last[0] + nx * o, last[1] + ny * o, x + nx * o, y + ny * o, 1]);
        }
      } else if (path === 'web' || path === 'fur') {
        const reach = s.reach / 100, r2 = reach * reach, C = this.centers;
        const from = Math.max(0, C.length - 400);
        for (let k = C.length - 1; k >= from; k--) {
          const q = C[k], ex = q[0] - x, ey = q[1] - y, dd = ex * ex + ey * ey;
          if (dd > r2 || dd < 1e-10) continue;
          if (R() >= s.density) continue;
          if (path === 'web') segs.push([q[0], q[1], x, y, 0.45]);
          else segs.push([x + ex * 0.65, y + ey * 0.65, x - ex * 0.35, y - ey * 0.35, 0.4]);
        }
      }
    }
    this.centers.push([x, y]);
    if (this.centers.length > 1200) this.centers.splice(0, 400);
    if (!this.first) this.first = [x, y];
    let sid;
    if (sidE !== null) sid = sidE;
    else {
      sid = this.shapeId;
      if (this.seq.length > 1) {
        sid = s.seqMode === 'random' ? this.seq[Math.floor(R() * this.seq.length)] : this.seq[this.sn % this.seq.length];
        this.sn++;
      }
      if (sid === 46) sid = SCHEM_MIX[Math.floor(R() * SCHEM_MIX.length)];   // Schematic: a random part each stamp
    }
    let shapes = noShape || sid < 0 || staffBar || path === 'molecule' || path === 'tree' ? [] : [[x, y, r, rot, sid]];
    for (const e of extra) if (e[4] === null) { if (sid >= 0 && !noShape) shapes.push([e[0], e[1], e[2], e[3], sid]); } else shapes.push(e);
    if (s.recKids > 0 && shapes.length && shapes[0][4] === sid && path !== 'tree') this._children(shapes, s);
    this.lastR = r;
    if (dots && dots.length) {   // junction dots (schematic) or pads (PCB) where wires meet
      const dr = Math.max(lw * 2.2, r * 0.07);
      for (const q of dots) shapes.push([q[0], q[1], dr, 0, 0]);
    }
    // Radial arcs with Fill: a solid sector from the stroke's start out to the stamp (Fan angle wide; 300° = pac-man)
    if (path === 'fan') {
      shapes = [];
      if (s.fill && this.first && !noShape) {
        const fx = this.first[0], fy = this.first[1], dl = Math.hypot(x - fx, y - fy);
        const k = Math.min(1, Math.max(0, (((s.fanAngle || 90) / 360) - 0.08) / 0.85));
        if (dl > 1e-4) shapes = [[fx, fy, dl, Math.atan2(y - fy, x - fx) + Math.PI / 2, 32, k]];
      }
    }
    // Rays + Wedge shape = light beams: each wedge's apex sits on the stroke's start and it reaches the stamp
    if (path === 'rays' && sid === 32 && this.first && !noShape) {
      const fx = this.first[0], fy = this.first[1], dl = Math.hypot(x - fx, y - fy);
      shapes = dl > 1e-4 ? [[fx, fy, dl, Math.atan2(y - fy, x - fx) + Math.PI / 2, 32]] : [];
    }
    this._emit(segs, shapes, base, lw, wm, out, 0);
  }

  // Recursion > Fractal children: copies round the shape, smaller, and copies round those (not back toward the parent)
  _children(shapes, s) {
    const kids = Math.round(s.recKids), depth = Math.max(1, Math.round(s.recKidDepth || 1));
    const sc = s.recKidScale || 0.42, dist = s.recKidDist || 1, tw = ((s.recKidTwist || 0) * Math.PI) / 180;
    const [x0, y0, r0, rot0, sid] = shapes[0];
    const add = (x, y, r, rot, back, lvl) => {
      for (let i = 0; i < kids && shapes.length < 700; i++) {
        const a = rot + (TAU * i) / kids;   // the shape's own corner directions (a polygon's points)
        if (back !== null && Math.abs(Math.atan2(Math.sin(a - back), Math.cos(a - back))) < Math.PI / kids * 0.999) continue;
        const d = r * (1 + sc) * dist, cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, cr = r * sc, crot = rot + tw;
        shapes.push([cx, cy, cr, crot, sid]);
        if (lvl < depth) add(cx, cy, cr, crot, a + Math.PI, lvl + 1);
      }
    };
    add(x0, y0, r0, rot0, null, 1);
  }

  // the shape for this stamp: the Then-shape sequence, then a random member of a "mixed" shape
  _pickSid() {
    const s = this.s, R = this.rng;
    let sid = this.shapeId;
    if (this.seq.length > 1) {
      sid = s.seqMode === 'random' ? this.seq[Math.floor(R() * this.seq.length)] : this.seq[this.sn % this.seq.length];
      this.sn++;
    }
    const mix = SHAPE_MIX[sid];
    if (mix) sid = mix[Math.floor(R() * mix.length)];
    return sid;
  }

  // flowchart arrow from box a to box b ([x, y, half width, half height]): out of a's side, right-angle bend, into b
  _arrow(a, b, r, segs) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return;
    let pts;
    if (Math.abs(dx) >= Math.abs(dy)) {
      const sx = Math.sign(dx), st = [a[0] + sx * a[2], a[1]];
      pts = Math.abs(dy) < b[3] * 0.7 ? [st, [b[0] - sx * b[2], a[1]]] : [st, [b[0], a[1]], [b[0], b[1] - Math.sign(dy) * b[3]]];
    } else {
      const sy = Math.sign(dy), st = [a[0], a[1] + sy * a[3]];
      pts = Math.abs(dx) < b[2] * 0.7 ? [st, [a[0], b[1] - sy * b[3]]] : [st, [a[0], b[1]], [b[0] - Math.sign(dx) * b[2], b[1]]];
    }
    for (let i = 1; i < pts.length; i++) segs.push([pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], 1]);
    const e = pts[pts.length - 1], f = pts[pts.length - 2], L = Math.hypot(e[0] - f[0], e[1] - f[1]);
    if (L < 1e-6) return;
    const ux = (e[0] - f[0]) / L, uy = (e[1] - f[1]) / L, h = r * 0.28;
    segs.push([e[0], e[1], e[0] - ux * h - uy * h * 0.6, e[1] - uy * h + ux * h * 0.6, 1]);
    segs.push([e[0], e[1], e[0] - ux * h + uy * h * 0.6, e[1] - uy * h - ux * h * 0.6, 1]);
  }

  // molecule: a skeletal zigzag chain on the 60° lattice that follows the pen; Branches adds benzene rings and
  // side groups (O, N, S, H, F letters, some with a double bond)
  _molecule(x, y, r, segs, extra) {
    const s = this.s, R = this.rng, b = r * 1.6, D60 = Math.PI / 3;
    const m = this.mol;
    if (!m) { this.mol = { v: [x, y], a: null, block: null }; return; }
    const tx = x - m.v[0], ty = y - m.v[1];
    if (Math.hypot(tx, ty) < b * 0.6) return;
    const ta = Math.atan2(ty, tx), diff = (a) => Math.abs(Math.atan2(Math.sin(a - ta), Math.cos(a - ta)));
    let a2;
    if (m.a === null) a2 = Math.PI / 6 + Math.round((ta - Math.PI / 6) / D60) * D60;
    else {
      const o = [m.a + D60, m.a - D60].filter((a) => m.block === null || diff(a - m.block + ta) > 0.1);
      a2 = o.length === 1 ? o[0] : (diff(o[0]) <= diff(o[1]) ? o[0] : o[1]);
    }
    const v = m.v, v2 = [v[0] + Math.cos(a2) * b, v[1] + Math.sin(a2) * b];
    segs.push([v[0], v[1], v2[0], v2[1], 1]);
    const par = (p, q, off, sh) => {   // a second line beside p-q (double bond), shortened at both ends
      const dx = q[0] - p[0], dy = q[1] - p[1], L = Math.hypot(dx, dy), nx = -dy / L * off, ny = dx / L * off;
      segs.push([p[0] + nx + dx * sh, p[1] + ny + dy * sh, q[0] + nx - dx * sh, q[1] + ny - dy * sh, 1]);
    };
    if (R() < 0.12) par(v, v2, (R() < 0.5 ? 1 : -1) * b * 0.17, 0.15);
    m.block = null;
    if (s.circuitBranch > 0 && R() < s.circuitBranch) {
      const ex = v2[0] - v[0], ey = v2[1] - v[1];
      if (R() < 0.6) {   // benzene ring on the bond, away from the previous bond
        const pv = m.a === null ? null : [v[0] - Math.cos(m.a) * b, v[1] - Math.sin(m.a) * b];
        let side = pv ? -Math.sign(ex * (pv[1] - v[1]) - ey * (pv[0] - v[0])) : (R() < 0.5 ? 1 : -1);
        if (!side) side = 1;
        const pts = [v, v2];
        for (let i = 2; i < 6; i++) {
          const a = a2 + side * D60 * (i - 1), q = pts[i - 1];
          pts.push([q[0] + Math.cos(a) * b, q[1] + Math.sin(a) * b]);
        }
        let cx = 0, cy = 0;
        for (const q of pts) { cx += q[0] / 6; cy += q[1] / 6; }
        for (let i = 1; i < 6; i++) segs.push([pts[i][0], pts[i][1], pts[(i + 1) % 6][0], pts[(i + 1) % 6][1], 1]);
        for (const i of [1, 3, 5]) {   // alternating inner double bonds
          const p = pts[i], q = pts[(i + 1) % 6], k = 0.22;
          const pi = [p[0] + (cx - p[0]) * k, p[1] + (cy - p[1]) * k], qi = [q[0] + (cx - q[0]) * k, q[1] + (cy - q[1]) * k];
          const dx = qi[0] - pi[0], dy = qi[1] - pi[1];
          segs.push([pi[0] + dx * 0.1, pi[1] + dy * 0.1, qi[0] - dx * 0.1, qi[1] - dy * 0.1, 1]);
        }
      } else {   // a side group at the new atom, on the lattice line the chain won't take next
        const sa = a2 + (R() < 0.5 ? 1 : -1) * D60, ux = Math.cos(sa), uy = Math.sin(sa);
        const e = [v2[0] + ux * b * 0.72, v2[1] + uy * b * 0.72];
        segs.push([v2[0], v2[1], e[0], e[1], 1]);
        const at = ATOMS[Math.floor(R() * ATOMS.length)];
        if (at === 117 && R() < 0.5) par(v2, e, b * 0.15, 0.05);
        extra.push([v2[0] + ux * b * 1.2, v2[1] + uy * b * 1.2, b * 0.5, 0, at]);
        m.block = sa;
      }
    }
    m.v = v2; m.a = a2;
  }

  // a wire from a to b: an L (schematic, along the last part's direction first) or straight + 45° (PCB traces)
  _route(a, b, horizFirst, pcb, segs) {
    const dx = b[0] - a[0], dy = b[1] - a[1];
    if (Math.abs(dx) < 1e-6 && Math.abs(dy) < 1e-6) return;
    let c;
    if (pcb) {
      const ax = Math.abs(dx), ay = Math.abs(dy);
      c = ax >= ay ? [a[0] + Math.sign(dx) * (ax - ay), a[1]] : [a[0], a[1] + Math.sign(dy) * (ay - ax)];
    } else c = horizFirst ? [b[0], a[1]] : [a[0], b[1]];
    if (Math.hypot(c[0] - a[0], c[1] - a[1]) > 1e-6) segs.push([a[0], a[1], c[0], c[1], 1]);
    if (Math.hypot(b[0] - c[0], b[1] - c[1]) > 1e-6) segs.push([c[0], c[1], b[0], b[1], 1]);
    if (this.cNodes) this.cNodes.push(c);
  }

  // one radial-arcs step from (cx, cy) out to (x, y): the two edges plus an arc ('arc') or a straight base ('straight')
  _fanSegs(cx, cy, x, y, mode, segs) {
    const rr = Math.hypot(x - cx, y - cy);
    if (rr <= 1e-4) return;
    const ang = Math.atan2(y - cy, x - cx), half = ((this.s.fanAngle || 90) * Math.PI) / 360;
    if (mode === 'straight' && half < 1.45) {   // up to ~166°: a triangle with its base square to the drag
      const e = rr / Math.cos(half);
      const ax = cx + Math.cos(ang - half) * e, ay = cy + Math.sin(ang - half) * e;
      const bx = cx + Math.cos(ang + half) * e, by = cy + Math.sin(ang + half) * e;
      segs.push([cx, cy, ax, ay, 0.9], [ax, ay, bx, by, 1], [cx, cy, bx, by, 0.9]);
      return;
    }
    const n = Math.min(400, Math.max(2, Math.ceil((2 * half * rr) / 0.004)));
    let px = cx + Math.cos(ang - half) * rr, py = cy + Math.sin(ang - half) * rr;
    segs.push([cx, cy, px, py, 0.9]);
    for (let i = 1; i <= n; i++) {
      const t = ang - half + (2 * half * i) / n, qx = cx + Math.cos(t) * rr, qy = cy + Math.sin(t) * rr;
      segs.push([px, py, qx, qy, 1]);
      px = qx; py = qy;
    }
    segs.push([cx, cy, px, py, 0.9]);
  }

  // Fan edge 'tri' (arcs in a triangle): the triangle round the arcs, from the start to where the pen is.
  // It follows the pen while drawing (tip) and is kept once, when the stroke ends (feed past the last point).
  _fanTip(out) {
    const s = this.s;
    if (this.path !== 'fan' || s.fanEdge !== 'tri' || !this.first || !this.prev) return;
    const lw = Math.max(0, s.lineW) / 1000;
    if (lw <= 0) return;
    const segs = [];
    this._fanSegs(this.first[0], this.first[1], this.prev[0], this.prev[1], 'straight', segs);
    if (!segs.length) return;
    const base = { dist: this.dist, r: s.size / 200, hj: 0, lj: 0, sw: 0, a: clamp(s.opacity, 0, 1) };
    this._emit(segs, [], base, lw, 1, out, 0);
  }
  tip() {
    const out = { segs: [], shapes: [] };
    this._fanTip(out);
    return out.segs;
  }

  // grid snapping: square, hex (pointy-top rows), triangle (alternating up / down cells, down ones turned 180°)
  // or polar (rings × spokes around the symmetry centre, shapes turned to face outward).
  // Returns [x, y, extra rotation], or null when One per cell already filled that cell.
  _snap(x, y, s) {
    const c = Math.max(0.002, s.gridSize / 100), type = s.gridType || 'square';
    let gx, gy, key, extra = 0;
    const flat = type === 'hexflat';   // flat-top hexes: the pointy-top lattice with x and y swapped
    if (flat) { const t = x; x = y; y = t; }
    if (type === 'hex' || flat) {
      const h = c * Math.sqrt(3) / 2;
      const rf = y / h, qf = x / c - rf / 2, sf = -qf - rf;
      let q = Math.round(qf), r = Math.round(rf);
      const sr = Math.round(sf), dq = Math.abs(q - qf), dr = Math.abs(r - rf), ds = Math.abs(sr - sf);
      if (dq > dr && dq > ds) q = -r - sr; else if (dr > ds) r = -q - sr;
      gx = c * (q + r / 2); gy = h * r; key = 'h' + q + ',' + r;
      if (flat) { const t = gx; gx = gy; gy = t; }
    } else if (type === 'tri') {
      const h = c * Math.sqrt(3) / 2, j0 = Math.floor(y / h), k0 = Math.floor((2 * x) / c);
      let best = Infinity;
      for (let j = j0 - 1; j <= j0 + 1; j++) for (let k = k0 - 2; k <= k0 + 2; k++) {
        const up = (((k + j) % 2) + 2) % 2 === 0;
        const cx = ((k + 1) * c) / 2, cy = j * h + (up ? (2 * h) / 3 : h / 3);
        const d = (cx - x) * (cx - x) + (cy - y) * (cy - y);
        if (d < best) { best = d; gx = cx; gy = cy; key = 't' + k + ',' + j; extra = up ? 0 : Math.PI; }
      }
    } else if (type === 'polar') {
      const cx = s.symCx * this.env.ax, cy = s.symCy * this.env.ay;
      const dx = x - cx, dy = y - cy, ring = Math.round(Math.hypot(dx, dy) / c);
      if (ring === 0) { gx = cx; gy = cy; key = 'p0'; }
      else {
        const N = Math.max(3, Math.round(s.gridSpokes || 12)), st = (Math.PI * 2) / N;
        const k = ((Math.round(Math.atan2(dy, dx) / st) % N) + N) % N, ang = k * st;
        gx = cx + Math.cos(ang) * ring * c; gy = cy + Math.sin(ang) * ring * c;
        key = 'p' + ring + ',' + k; extra = ang + Math.PI / 2;
      }
    } else {
      const ix = Math.floor(x / c), iy = Math.floor(y / c);
      if (s.gridBig > 0 && this.rng() < s.gridBig) {   // Big blocks: a 2×2-cell block on the nearest grid corner
        const jx = Math.round(x / c), jy = Math.round(y / c);
        const ks = [(jx - 1) + ',' + (jy - 1), jx + ',' + (jy - 1), (jx - 1) + ',' + jy, jx + ',' + jy];
        if (!s.onePerCell || ks.every((k) => !this.cells.has(k))) {
          if (s.onePerCell) ks.forEach((k) => this.cells.add(k));
          return [jx * c, jy * c, 0, c / 2];
        }
      }
      gx = (ix + 0.5) * c; gy = (iy + 0.5) * c; key = ix + ',' + iy;
    }
    if (s.onePerCell) {
      if (this.cells.has(key)) return null;
      this.cells.add(key);
    }
    return [gx, gy, extra];
  }

  // stepped Deco frame: nested setback rectangles (one per Copy) with the shape as corner and centre ornaments
  _frame(out) {
    const P = this.st.pts, n = this.count(), env = this.env, s = this.s;
    let x0 = P[0] * env.ax, y0 = P[1] * env.ay, x1 = P[(n - 1) * 4] * env.ax, y1 = P[(n - 1) * 4 + 1] * env.ay;
    if (x1 < x0) [x0, x1] = [x1, x0];
    if (y1 < y0) [y0, y1] = [y1, y0];
    if (x1 - x0 < 0.01 || y1 - y0 < 0.01) return;
    const r = s.size / 200;
    const base = this._base(r, 0, s.opacity);
    const lw = Math.max(0.0005, Math.max(0, s.lineW) / 1000);
    const c = Math.min(Math.max(r * 1.2, 0.01), (x1 - x0) / 3, (y1 - y0) / 3);
    const gapF = Math.max(lw * 3, 0.006) * (s.stripeGap || 1.5);
    const segs = [];
    const frames = Math.max(1, Math.round(s.count));
    for (let f = 0; f < frames; f++) {
      const ins = f * gapF;
      const a0 = x0 + ins, b0 = y0 + ins, a1 = x1 - ins, b1 = y1 - ins;
      const cf = Math.max(c - ins * 0.5, c * 0.4);
      if (a1 - a0 < cf * 2 || b1 - b0 < cf * 2) break;
      const pts = steppedRect(a0, b0, a1, b1, cf);
      for (let k = 0; k < pts.length; k++) {
        const A = pts[k], B = pts[(k + 1) % pts.length];
        segs.push([A[0], A[1], B[0], B[1], 1]);
      }
    }
    const shapes = [];
    if (this.shapeId >= 0) {
      const q = Math.PI / 4;
      shapes.push([x0, y0, r, -q], [x1, y0, r, q], [x1, y1, r, 3 * q], [x0, y1, r, -3 * q]);
      shapes.push([(x0 + x1) / 2, y0, r * 1.4, 0], [(x0 + x1) / 2, y1, r * 1.4, Math.PI]);
    }
    this._emit(segs, shapes, base, lw, 1, out, 1);   // Copies made the nested frames; ornaments get one copy each
  }

  // lines + shapes in base space -> stamps, through the symmetry copies
  _emit(segs, shapes, base, lw, wm, out, copiesOverride) {
    const s0 = out.segs.length, h0 = out.shapes.length;
    this._emit2(segs, shapes, base, lw, wm, out, copiesOverride);
    this._depth(out, s0, h0);
  }

  // Depth (3D): the stamps just made get a height above their layer, and with Extrude slices a stack of copies
  // up to Height (shrinking, twisting and lightening on the way up) — solid columns, cones and towers in the 3D view.
  _depth(out, s0, h0) {
    const s = this.s, mode = s.depthMode || 'flat', n = Math.max(1, Math.round(s.depthSlices || 1)), up = !!s.upright;
    if (mode === 'flat' && n < 2 && !up) return;
    const H = s.depthHeight || 0;
    let zb = 0, hh = H;
    if (mode === 'rise') zb = H * this.dist;
    else if (mode === 'wave') zb = H * 0.5 * (1 + Math.sin(this.dist * TAU * (s.depthWaves || 3)));
    else if (mode === 'scatter') zb = this.rng() * H;
    if (s.depthJit > 0) hh *= 1 - s.depthJit * this.rng();
    const segs = out.segs.slice(s0), shapes = out.shapes.slice(h0);
    for (const g of segs) { g.z = zb; g.up = up; }
    for (const g of shapes) { g.z = zb; g.up = up; }
    if (n < 2) return;
    const shrink = s.depthShrink != null ? s.depthShrink : 1, tw = ((s.depthTwist || 0) * Math.PI) / 180, shade = s.depthShade || 0;
    const tint = (col, t) => { const k = 1 - shade * (1 - t); return [col[0] * k, col[1] * k, col[2] * k]; };
    const oS = segs.map((g) => g.col), oH = shapes.map((g) => g.col);
    segs.forEach((g, i) => { g.col = tint(oS[i], 0); });
    shapes.forEach((g, i) => { g.col = tint(oH[i], 0); });
    for (let j = 1; j < n; j++) {
      const t = j / (n - 1), sc = 1 + (shrink - 1) * t, z = zb + hh * t;
      segs.forEach((g, i) => {
        const mx = (g.x + g.x2) / 2, my = (g.y + g.y2) / 2;
        out.segs.push(Object.assign({}, g, { x: mx + (g.x - mx) * sc, y: my + (g.y - my) * sc, x2: mx + (g.x2 - mx) * sc, y2: my + (g.y2 - my) * sc, z, col: tint(oS[i], t) }));
      });
      shapes.forEach((g, i) => {
        out.shapes.push(Object.assign({}, g, { r: g.r * sc, wl: g.wl * sc, rot: g.rot + tw * t, z, col: tint(oH[i], t) }));
      });
    }
  }

  _emit2(segs, shapes, base, lw, wm, out, copiesOverride) {
    const s = this.s, sym = this.sym;
    const n = copiesOverride || Math.max(1, Math.round(s.count));
    const lift = s.stackY || 0;
    let sx0 = 0, sy0 = 0;
    if (sym.wall) {   // wallpaper: bring this batch into the lattice cell at the origin first (one shift for all its points)
      const an = shapes.length ? shapes[0] : segs.length ? segs[0] : null;
      if (an) {
        const W = sym.wall, ry = an[1] - sym.cy, v = Math.floor(ry / W.b[1]), u = Math.floor((an[0] - sym.cx - (ry / W.b[1]) * W.b[0]) / W.a[0]);
        sx0 = u * W.a[0] + v * W.b[0]; sy0 = v * W.b[1];
      }
    }
    for (const T of sym.list) {
      const tx = T.tx || 0, ty = T.ty || 0, kk = T.kk || 1, ka = T.ka || 0, kc = T.kc != null ? T.kc : 1, ks = T.ks || 0;
      const tp = (px, py) => {
        let dx = px - sx0 - sym.cx;
        const dy = py - sy0 - sym.cy;
        if (T.m) dx = -dx;
        const qx = dx * T.c - dy * T.s + tx, qy = dx * T.s + dy * T.c + ty;   // the symmetry copy (relative to the centre)
        return kk === 1 && !ka ? [sym.cx + qx, sym.cy + qy] : [sym.cx + kk * (qx * kc - qy * ks), sym.cy + kk * (qx * ks + qy * kc)];
      };
      for (const g of segs) {
        const a = tp(g[0], g[1]), b = tp(g[2], g[3]);
        const col = this._color(base, 0, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0);
        out.segs.push({ k: 1, x: a[0], y: a[1], x2: b[0], y2: b[1], w: lw * (g[5] || 1) * kk, col, a: base.a * g[4], glow: this.glowR * kk });
      }
      for (const sh of shapes) {
        const x = sh[0], y = sh[1], r = sh[2], rot = sh[3], sid = sh[4] != null ? sh[4] : this.shapeId;
        const ux = Math.sin(rot), uy = -Math.cos(rot);     // the shape's "up"
        let off = 0;
        for (let j = 0; j < n; j++) {
          const rj = r * Math.pow(s.nest, j);
          if (j > 0) off += lift * 0.8 * r * (Math.pow(s.nest, j - 1) + Math.pow(s.nest, j));   // tiered stack
          const c = tp(x + ux * off, y + uy * off);
          let rj0 = rot + (j * s.twist * Math.PI) / 180;
          if (T.m) rj0 = -rj0;   // M·R(θ) = R(−θ)·M, and the flip supplies the M
          const col = this._color(base, j, c[0], c[1], rj);
          out.shapes.push({
            k: 0, x: c[0], y: c[1], r: rj * kk, rot: rj0 + T.th + ka, id: sid,
            sides: sid === 20 ? this.rng() : s.sides, sp: sh[5] != null ? sh[5] : s.sp, asp: sh[5] != null ? 1 : s.aspect,
            wl: (s.outline / 1000) * wm * kk, fa: s.fill ? s.fillA : 0, shade: s.shade,
            stripes: Math.max(1, Math.round(s.stripes || 1)), gap: s.stripeGap || 0, metal: s.metal || 0,
            col, a: base.a, flip: T.m, glow: this.glowR * kk
          });
          if (j === 0 && s.drip > 0 && !this.erase && this.rng() < s.drip) this._drip(out, c[0], c[1], rj * kk, col, base.a);
        }
      }
    }
  }

  // paint drips: 1–3 runs straight down the canvas (always down, whatever the symmetry), each with a thicker
  // neck where it leaves the shape, a thin trail and a bead at the end
  _drip(out, x, y, r, col, a) {
    const R = this.rng, s = this.s, n = 1 + Math.floor(R() * R() * 3);
    for (let i = 0; i < n; i++) {
      const x0 = x + (R() - 0.5) * r * 1.1, y0 = y + r * (0.15 + R() * 0.45);
      const L = (s.dripLen || 2) * r * (0.25 + R() * R() * 1.3), w = r * (0.06 + R() * 0.1);
      const seg = (ya, yb, ww) => out.shapes.push({ k: 1, x: x0, y: ya, x2: x0, y2: yb, w: ww, col, a });
      seg(y0 - w, y0 + L * 0.22, w * 1.9);
      seg(y0, y0 + L * 0.55, w * 1.35);
      seg(y0, y0 + L, w);
      out.shapes.push({ k: 0, x: x0, y: y0 + L, r: w * 0.95, rot: 0, id: 0, sides: 0, sp: 0, asp: 1, wl: 0, fa: 1, shade: 1, stripes: 1, gap: 0, metal: 0, col, a, flip: false });
    }
  }

  _color(base, j, x, y, r) {
    if (this.erase) return [1, 1, 1];
    const s = this.s;
    let c;
    switch (s.cmode) {
      case 'swatch': c = this.sw[(base.sw + j) % 5]; break;
      case 'next': c = this.sw[((this.st.ci | 0) + this.vi + j) % 5]; break;   // Deco Sketch's Color Cycle: next swatch per stroke / polyline side
      case 'cycle': c = hslRgb([this.hsl0[0] + s.cycle * base.dist + j * 0.07, Math.max(this.hsl0[1], 0.35), clamp(this.hsl0[2], 0.25, 0.75)]); break;
      case 'gradient': {
        const L = Math.max(0.01, s.gradLen / 100);
        let t = base.dist / L + j * 0.12;
        t = t % 2; if (t > 1) t = 2 - t;
        const k = Math.min(255, Math.floor(t * 255)) * 4, lut = this.lut;
        c = [lut[k] / 255, lut[k + 1] / 255, lut[k + 2] / 255];
        break;
      }
      case 'photo': c = this.env.samplePhoto ? this.env.samplePhoto(x, y, s.sample === 'area' ? r : 0) : this.col0; break;
      default: c = this.col0;
    }
    if (base.hj || base.lj) {
      const h = rgbHsl(c);
      c = hslRgb([h[0] + base.hj * 0.5, h[1], clamp(h[2] + base.lj * 0.5, 0, 1)]);
    }
    return c;
  }
}

// the settings a stroke keeps (everything that shapes its stamps)
export const STROKE_KEYS = [
  'angleStep', 'fanAngle', 'fanEdge', 'gridBig', 'circuitStyle', 'circuitBranch', 'recDepth', 'recScale', 'recTurn', 'recKids', 'recKidDepth', 'recKidScale', 'recKidDist', 'recKidTwist', 'treeDepth', 'treeAngle', 'treeRatio', 'treeJit', 'depthMode', 'depthHeight', 'depthSlices', 'depthShrink', 'depthTwist', 'depthShade', 'depthWaves', 'depthJit', 'upright', 'streakDir', 'streakWJit', 'drip', 'dripLen', 'glow', 'glowSize', 'streakLen', 'streakCross', 'streakMode', 'radarRays', 'rayW', 'radarSnap', 'shape', 'shape2', 'shape3', 'seqMode', 'lens', 'lensAmt', 'gridType', 'gridSpokes', 'path', 'spacing', 'count', 'nest', 'twist', 'stackY', 'aspect', 'sides', 'sp',
  'size', 'sizeJit', 'outline', 'stripes', 'stripeGap', 'lineW', 'fill', 'fillA', 'shade', 'metal',
  'angle', 'angleJit', 'randAngle', 'follow',
  'scatter', 'grid', 'gridSize', 'onePerCell', 'spdSize', 'spdWidth', 'spdAlpha', 'pressure', 'opacity',
  'reach', 'density', 'blend', 'cmode', 'color', 's1', 's2', 's3', 's4', 's5', 'cycle', 'grad', 'gradLen',
  'hueJit', 'litJit', 'sample', 'sym', 'symN', 'symCx', 'symCy', 'wpGroup', 'wpCell', 'wpAspect', 'wpFit'
];
