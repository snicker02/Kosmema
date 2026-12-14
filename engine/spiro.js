// Kosmema — Spirograph: hypotrochoid, epitrochoid and rose curves, made as an ordinary stroke so every brush,
// symmetry, recursion and layer setting applies to them like to a hand-drawn line.
// Ported from Wireframe Trail Studio's spirograph tool, with whole-number teeth so every curve closes.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)

const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) { const t = b; b = a % b; a = t; } return a || 1; };

// o: { type: 'hypo' | 'epi' | 'rose', ring, wheel, pen (fraction of the wheel radius), petals, petalDiv, turn (deg), laps (0..1) }
// Returns unit-scale points [[x, y], ...] whose largest radius is 1, centred on 0.
export function spiroCurve(o) {
  const out = [];
  const laps = Math.min(1, Math.max(0.02, o.laps == null ? 1 : o.laps));
  const rot = ((o.turn || 0) * Math.PI) / 180, c = Math.cos(rot), s = Math.sin(rot);
  const push = (x, y) => out.push([x * c - y * s, x * s + y * c]);
  if (o.type === 'rose') {
    // r = cos(n/d · θ): closes after π·d when n·d is odd, else 2π·d
    let n = Math.max(1, Math.round(o.petals || 1)), d = Math.max(1, Math.round(o.petalDiv || 1));
    const g = gcd(n, d); n /= g; d /= g;
    const k = n / d, span = ((n * d) % 2 ? Math.PI : Math.PI * 2) * d * laps;
    const N = Math.min(12000, Math.max(240, Math.ceil(180 * d * Math.max(1, k))));
    const M = Math.max(2, Math.round(N * laps));
    for (let i = 0; i <= M; i++) { const th = (span * i) / M, r = Math.cos(k * th); push(r * Math.cos(th), r * Math.sin(th)); }
    return out;
  }
  const R = Math.max(2, Math.round(o.ring || 96));
  let r = Math.max(1, Math.round(o.wheel || 52));
  if (o.type !== 'epi' && r >= R) r = R - 1;   // the wheel has to fit inside the ring
  const d = Math.max(0, o.pen == null ? 0.8 : o.pen) * r;
  const turns = d > 0 ? r / gcd(R, r) : 1;          // turns of the wheel round the ring before the pen comes home
  const ext = o.type === 'epi' ? R + r + d : Math.abs(R - r) + d || 1;
  const N = Math.min(20000, Math.max(240, Math.ceil(turns * Math.max(160, (R / r) * 60))));
  const M = Math.max(2, Math.round(N * laps));
  const T = Math.PI * 2 * turns * laps;
  for (let i = 0; i <= M; i++) {
    const t = (T * i) / M;
    let x, y;
    if (o.type === 'epi') { const q = (R + r) / r; x = (R + r) * Math.cos(t) - d * Math.cos(q * t); y = (R + r) * Math.sin(t) - d * Math.sin(q * t); }
    else { const q = (R - r) / r; x = (R - r) * Math.cos(t) + d * Math.cos(q * t); y = (R - r) * Math.sin(t) - d * Math.sin(q * t); }
    push(x / ext, y / ext);
  }
  return out;
}

// spirograph settings from the kit's values
export function spiroOpts(v) {
  return { type: v.spType, ring: v.spRing, wheel: v.spWheel, pen: v.spPen, petals: v.spPetals, petalDiv: v.spPetalDiv, turn: v.spTurn, laps: v.spLaps };
}
