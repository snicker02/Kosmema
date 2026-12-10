// Kosmema — Auto: strokes that follow the contours of the photo.
// The photo is resampled into a grid in canvas space, its structure tensor (smoothed gradient outer product)
// gives a stable edge direction and strength at every point, and evenly spaced streamlines
// (Jobard–Lefer style: a seed needs room, a line stops when it runs into another) are traced along the edges.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)

function boxBlur(src, w, h, r) {
  if (r < 1) return src;
  const tmp = new Float32Array(w * h), out = new Float32Array(w * h), n = 2 * r + 1;
  for (let y = 0; y < h; y++) {
    let acc = 0;
    const row = y * w;
    for (let x = -r; x <= r; x++) acc += src[row + Math.min(w - 1, Math.max(0, x))];
    for (let x = 0; x < w; x++) {
      tmp[row + x] = acc / n;
      acc += src[row + Math.min(w - 1, x + r + 1)] - src[row + Math.max(0, x - r)];
    }
  }
  for (let x = 0; x < w; x++) {
    let acc = 0;
    for (let y = -r; y <= r; y++) acc += tmp[Math.min(h - 1, Math.max(0, y)) * w + x];
    for (let y = 0; y < h; y++) {
      out[y * w + x] = acc / n;
      acc += tmp[Math.min(h - 1, y + r + 1) * w + x] - tmp[Math.max(0, y - r) * w + x];
    }
  }
  return out;
}

// photo: Photo (engine/photo.js, already fitted to the canvas aspect); aspect = canvas W / H
export function buildField(photo, aspect, smooth) {
  const L = photo.levels[0], pm = photo.pm;
  const long = 512;
  const gw = aspect >= 1 ? long : Math.max(16, Math.round(long * aspect));
  const gh = aspect >= 1 ? Math.max(16, Math.round(long / aspect)) : long;
  const lum = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const u = ((x + 0.5) / gw) * pm[0] + pm[2], v = ((y + 0.5) / gh) * pm[1] + pm[3];
      const px = Math.min(L.w - 1, Math.max(0, u * L.w - 0.5)), py = Math.min(L.h - 1, Math.max(0, v * L.h - 0.5));
      const x0 = Math.floor(px), y0 = Math.floor(py), x1 = Math.min(x0 + 1, L.w - 1), y1 = Math.min(y0 + 1, L.h - 1);
      const fx = px - x0, fy = py - y0, d = L.d;
      const g = (i) => 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const a = g((y0 * L.w + x0) * 4) * (1 - fx) + g((y0 * L.w + x1) * 4) * fx;
      const b = g((y1 * L.w + x0) * 4) * (1 - fx) + g((y1 * L.w + x1) * 4) * fx;
      lum[y * gw + x] = (a * (1 - fy) + b * fy) / 255;
    }
  }
  const lb = boxBlur(boxBlur(lum, gw, gh, 1), gw, gh, 1);
  let xx = new Float32Array(gw * gh), xy = new Float32Array(gw * gh), yy = new Float32Array(gw * gh);
  for (let y = 0; y < gh; y++) {
    for (let x = 0; x < gw; x++) {
      const i = y * gw + x;
      const xm = Math.max(0, x - 1), xp = Math.min(gw - 1, x + 1), ym = Math.max(0, y - 1), yp = Math.min(gh - 1, y + 1);
      const gx = (lb[y * gw + xp] - lb[y * gw + xm]) * 2 + (lb[ym * gw + xp] - lb[ym * gw + xm]) + (lb[yp * gw + xp] - lb[yp * gw + xm]);
      const gy = (lb[yp * gw + x] - lb[ym * gw + x]) * 2 + (lb[yp * gw + xm] - lb[ym * gw + xm]) + (lb[yp * gw + xp] - lb[ym * gw + xp]);
      xx[i] = gx * gx; xy[i] = gx * gy; yy[i] = gy * gy;
    }
  }
  const r = 1 + Math.round(smooth * 7);
  xx = boxBlur(boxBlur(xx, gw, gh, r), gw, gh, r);
  xy = boxBlur(boxBlur(xy, gw, gh, r), gw, gh, r);
  yy = boxBlur(boxBlur(yy, gw, gh, r), gw, gh, r);
  // edge strength = sqrt of the larger eigenvalue, normalised by its 95th percentile
  const e = new Float32Array(gw * gh);
  for (let i = 0; i < e.length; i++) {
    const tr = xx[i] + yy[i], df = Math.sqrt((xx[i] - yy[i]) * (xx[i] - yy[i]) + 4 * xy[i] * xy[i]);
    e[i] = Math.sqrt(Math.max(0, (tr + df) / 2));
  }
  const sample = [];
  for (let i = 0; i < e.length; i += 7) sample.push(e[i]);
  sample.sort((a, b) => a - b);
  const p95 = sample[Math.floor(sample.length * 0.95)] || 1e-6;
  for (let i = 0; i < e.length; i++) e[i] = Math.min(1, e[i] / Math.max(p95, 1e-6));
  return { gw, gh, xx, xy, yy, e };
}

function bil(a, f, x, y) {
  const { gw, gh } = f;
  x = Math.min(gw - 1.001, Math.max(0, x - 0.5)); y = Math.min(gh - 1.001, Math.max(0, y - 0.5));
  const x0 = Math.floor(x), y0 = Math.floor(y), fx = x - x0, fy = y - y0, i = y0 * gw + x0;
  return (a[i] * (1 - fx) + a[i + 1] * fx) * (1 - fy) + (a[i + gw] * (1 - fx) + a[i + gw + 1] * fx) * fy;
}
// unit tangent along the edge (perpendicular to the dominant gradient)
function tangent(f, x, y) {
  const a = bil(f.xx, f, x, y), b = bil(f.xy, f, x, y), c = bil(f.yy, f, x, y);
  const th = 0.5 * Math.atan2(2 * b, a - c);
  return [-Math.sin(th), Math.cos(th)];
}

// o: { mode:'edges'|'flow', maxLines, gap (fraction of short side), minLen, maxLen (fractions), edge (0..1) }
// returns strokes as arrays of [u, v] in canvas-normalised coordinates, strongest edges first
export function traceLines(f, o, rng) {
  const { gw, gh } = f, S = Math.min(gw, gh);
  const dsep = Math.max(1.5, o.gap * S), dtest = dsep * 0.5;
  const cw = Math.max(1, Math.ceil(gw / dtest)), ch = Math.max(1, Math.ceil(gh / dtest));
  const occ = new Int32Array(cw * ch).fill(-1);
  const cellOf = (x, y) => Math.min(ch - 1, Math.floor(y / dtest)) * cw + Math.min(cw - 1, Math.floor(x / dtest));
  const minSteps = Math.max(3, Math.round(o.minLen * S)), maxSteps = Math.max(minSteps + 1, Math.round(o.maxLen * S));
  const stopE = o.mode === 'edges' ? o.edge * 0.55 : -1;
  const cosMax = Math.cos((55 * Math.PI) / 180);

  const roomy = (x, y) => {   // no accepted line within dsep
    const R = Math.ceil(dsep / dtest), cx = Math.floor(x / dtest), cy = Math.floor(y / dtest);
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const X = cx + i, Y = cy + j;
      if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue;
      if (occ[Y * cw + X] >= 0) return false;
    }
    return true;
  };
  const half = (sx, sy, sign) => {
    const pts = [];
    let [dx, dy] = tangent(f, sx, sy);
    dx *= sign; dy *= sign;
    let x = sx, y = sy;
    for (let k = 0; k < maxSteps; k++) {
      let [tx, ty] = tangent(f, x, y);
      let dot = tx * dx + ty * dy;
      if (dot < 0) { tx = -tx; ty = -ty; dot = -dot; }
      if (dot < cosMax) break;
      dx = tx; dy = ty;
      x += dx; y += dy;
      if (x < 0 || y < 0 || x >= gw || y >= gh) break;
      if (occ[cellOf(x, y)] >= 0) break;
      if (stopE >= 0 && bil(f.e, f, x, y) < stopE) break;
      pts.push([x, y]);
    }
    return pts;
  };

  // seeds: edge pixels strongest first (edges), or the whole grid shuffled (flow)
  let seeds = [];
  const stride = Math.max(1, Math.floor(dtest / 2));
  for (let y = 1; y < gh - 1; y += stride) for (let x = 1; x < gw - 1; x += stride) {
    const e = f.e[y * gw + x];
    if (o.mode === 'edges' && e < o.edge) continue;
    seeds.push([x + 0.5, y + 0.5, o.mode === 'edges' ? e + rng() * 0.15 : rng()]);
  }
  seeds.sort((a, b) => b[2] - a[2]);

  const lines = [];
  for (const sd of seeds) {
    if (lines.length >= o.maxLines) break;
    const [sx, sy] = sd;
    if (!roomy(sx, sy)) continue;
    const back = half(sx, sy, -1), fwd = half(sx, sy, 1);
    if (back.length + fwd.length + 1 < minSteps) continue;
    const pts = back.reverse().concat([[sx, sy]], fwd);
    const id = lines.length;
    for (const p of pts) { const c = cellOf(p[0], p[1]); if (occ[c] < 0) occ[c] = id; }
    lines.push(pts.map((p) => [p[0] / gw, p[1] / gh]));
  }
  return lines;
}
