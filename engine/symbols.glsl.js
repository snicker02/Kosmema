// Kosmema — symbol shapes (ids 47-121) as GLSL: more electronics, logic gates, alchemy, astrology,
// music, map signs, sacred geometry, flowchart boxes and atom letters. Each is drawn as strokes of width 2·th.
// Local space: x along the stamp's angle, +y up; everything fits in [-1, 1].
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)
export const SYMBOLS_GLSL = `
const float DG = 0.01745329;
float sgA(vec2 p, vec2 c, float r, float a0, float span) {   // arc, counter-clockwise from a0 (degrees) over span
  vec2 q = p - c;
  float t = mod(atan(q.y, q.x) / DG - a0, 360.0);
  if (t <= span) return abs(length(q) - r);
  vec2 e0 = c + r * vec2(cos(a0 * DG), sin(a0 * DG)), e1 = c + r * vec2(cos((a0 + span) * DG), sin((a0 + span) * DG));
  return min(length(p - e0), length(p - e1));
}
float sgR(vec2 p, vec2 c, float r) { return abs(length(p - c) - r); }
float sgT(vec2 p, vec2 a, vec2 b, vec2 c) { return min(min(sdSeg(p, a, b), sdSeg(p, b, c)), sdSeg(p, c, a)); }
float sgE(vec2 q, vec2 ab) { float k0 = length(q / ab), k1 = length(q / (ab * ab)); return k0 * (k0 - 1.0) / max(k1, 1e-4); }
float sgS(vec2 p, vec2 a, vec2 b, float d) { return min(d, sdSeg(p, a, b)); }
float sgWave(vec2 p, float y0, float r) {   // a row of alternating half circles: a wave line
  float d = 1e5;
  for (int i = 0; i < 4; i++) {
    vec2 q = p - vec2(-0.75 + 0.5 * float(i), y0);
    float s = mod(float(i), 2.0) < 0.5 ? q.y : -q.y;
    d = min(d, s >= 0.0 ? abs(length(q) - r) : length(vec2(abs(q.x) - r, q.y)));
  }
  return d;
}
// logic gate bodies (x from -0.5 to the output tip)
float sgAnd(vec2 p) {
  float d = sdSeg(p, vec2(-0.5, 0.5), vec2(-0.5, -0.5));
  d = sgS(p, vec2(-0.5, 0.5), vec2(0.0, 0.5), d); d = sgS(p, vec2(-0.5, -0.5), vec2(0.0, -0.5), d);
  return min(d, sgA(p, vec2(0.0), 0.5, -90.0, 180.0));
}
float sgOr(vec2 p, float back) {
  float d = sgA(p, vec2(-0.85 + back, 0.0), 0.61, -55.0, 110.0);
  d = min(d, sgA(p, vec2(-0.5, -0.96), 1.46, 41.1, 48.9));
  return min(d, sgA(p, vec2(-0.5, 0.96), 1.46, 270.0, 48.9));
}
float sdSym(vec2 p, float id, float n, float k) {
  p.y = -p.y;                            // drawn with +y up on screen
  float th = id < 61.5 ? 0.035 + 0.07 * k : 0.012 + 0.07 * k;   // parts match the schematic set; the rest can go fine
  float d = 1e5;
  vec2 L = vec2(-0.97, 0.0), R = vec2(0.97, 0.0);
  if (id < 54.5) {                       // ---- more electronics
    if (id < 47.5) {                     // fuse
      d = abs(sdBox(p, vec2(0.55, 0.2))); d = sgS(p, L, R, d);
    } else if (id < 48.5) {              // potentiometer: resistor + wiper arrow
      d = sdSchem(p, 35.0, n, k) + 0.035 + 0.07 * k;
      d = sgS(p, vec2(0.0, 0.85), vec2(0.0, 0.34), d); d = sgS(p, vec2(0.0, 0.34), vec2(-0.12, 0.5), d); d = sgS(p, vec2(0.0, 0.34), vec2(0.12, 0.5), d);
    } else if (id < 49.5) {              // crystal
      d = abs(sdBox(p, vec2(0.14, 0.4)));
      d = sgS(p, vec2(-0.32, -0.45), vec2(-0.32, 0.45), d); d = sgS(p, vec2(0.32, -0.45), vec2(0.32, 0.45), d);
      d = sgS(p, L, vec2(-0.32, 0.0), d); d = sgS(p, vec2(0.32, 0.0), R, d);
    } else if (id < 50.5) {              // lamp: circle with a cross
      d = sgR(p, vec2(0.0), 0.5);
      d = sgS(p, vec2(-0.35, -0.35), vec2(0.35, 0.35), d); d = sgS(p, vec2(-0.35, 0.35), vec2(0.35, -0.35), d);
      d = sgS(p, L, vec2(-0.5, 0.0), d); d = sgS(p, vec2(0.5, 0.0), R, d);
    } else if (id < 51.5) {              // speaker
      d = abs(sdBox(p - vec2(-0.32, 0.0), vec2(0.13, 0.25)));
      d = sgS(p, vec2(-0.19, 0.25), vec2(0.3, 0.62), d); d = sgS(p, vec2(-0.19, -0.25), vec2(0.3, -0.62), d);
      d = sgS(p, vec2(0.3, 0.62), vec2(0.3, -0.62), d); d = sgS(p, L, vec2(-0.45, 0.0), d);
    } else if (id < 52.5) {              // antenna
      d = sdSeg(p, L, vec2(0.3, 0.0));
      d = sgS(p, vec2(0.3, 0.0), vec2(0.92, 0.5), d); d = sgS(p, vec2(0.3, 0.0), vec2(0.92, -0.5), d); d = sgS(p, vec2(0.92, 0.5), vec2(0.92, -0.5), d);
    } else if (id < 53.5) {              // motor: M in a circle
      d = sgR(p, vec2(0.0), 0.5);
      d = sgS(p, vec2(-0.22, -0.22), vec2(-0.22, 0.22), d); d = sgS(p, vec2(-0.22, 0.22), vec2(0.0, 0.0), d);
      d = sgS(p, vec2(0.0, 0.0), vec2(0.22, 0.22), d); d = sgS(p, vec2(0.22, 0.22), vec2(0.22, -0.22), d);
      d = sgS(p, L, vec2(-0.5, 0.0), d); d = sgS(p, vec2(0.5, 0.0), R, d);
    } else {                             // transformer: two coils and a core
      for (int i = 0; i < 4; i++) {
        float y = -0.45 + 0.3 * float(i);
        vec2 q = p - vec2(-0.3, y);
        d = min(d, q.x <= 0.0 ? abs(length(q) - 0.15) : length(vec2(q.x, abs(q.y) - 0.15)));
        q = p - vec2(0.3, y);
        d = min(d, q.x >= 0.0 ? abs(length(q) - 0.15) : length(vec2(q.x, abs(q.y) - 0.15)));
      }
      d = sgS(p, vec2(-0.07, -0.65), vec2(-0.07, 0.65), d); d = sgS(p, vec2(0.07, -0.65), vec2(0.07, 0.65), d);
      d = sgS(p, vec2(-0.3, 0.6), vec2(-0.6, 0.6), d); d = sgS(p, vec2(-0.6, 0.6), vec2(-0.6, 0.0), d); d = sgS(p, vec2(-0.6, 0.0), L, d);
      d = sgS(p, vec2(-0.3, -0.6), vec2(-0.6, -0.6), d);
      d = sgS(p, vec2(0.3, 0.6), vec2(0.6, 0.6), d); d = sgS(p, vec2(0.6, 0.6), vec2(0.6, 0.0), d); d = sgS(p, vec2(0.6, 0.0), R, d);
      d = sgS(p, vec2(0.3, -0.6), vec2(0.6, -0.6), d);
    }
  } else if (id < 60.5) {                // ---- logic gates: inputs at y = ±0.35, output on the axis
    float bub = 0.0, xo = 0.5, xi = -0.5;
    if (id < 55.5) d = sgAnd(p);
    else if (id < 56.5) { d = sgOr(p, 0.0); xo = 0.6; xi = -0.36; }
    else if (id < 57.5) {                // NOT: one input on the axis
      d = sgT(p, vec2(-0.5, 0.45), vec2(-0.5, -0.45), vec2(0.35, 0.0));
      d = min(d, sgR(p, vec2(0.45, 0.0), 0.1));
      d = sgS(p, L, vec2(-0.5, 0.0), d); d = sgS(p, vec2(0.55, 0.0), R, d);
      return d - th;
    }
    else if (id < 58.5) { d = sgAnd(p); bub = 1.0; }
    else if (id < 59.5) { d = sgOr(p, 0.0); xo = 0.6; xi = -0.36; bub = 1.0; }
    else { d = min(sgOr(p, 0.0), sgA(p, vec2(-1.0, 0.0), 0.61, -55.0, 110.0)); xo = 0.6; xi = -0.36; }
    if (bub > 0.5) { d = min(d, sgR(p, vec2(xo + 0.1, 0.0), 0.1)); xo += 0.2; }
    d = sgS(p, vec2(-0.97, 0.35), vec2(xi, 0.35), d); d = sgS(p, vec2(-0.97, -0.35), vec2(xi, -0.35), d);
    d = sgS(p, vec2(xo, 0.0), R, d);
  } else if (id < 68.5) {                // ---- alchemy
    vec2 tu0 = vec2(0.0, 0.75), tu1 = vec2(-0.7, -0.5), tu2 = vec2(0.7, -0.5);
    if (id < 62.5) d = sgT(p, tu0, tu1, tu2);
    else if (id < 63.5) d = sgT(p, -tu0, -tu1, -tu2);
    else if (id < 64.5) { d = sgT(p, tu0, tu1, tu2); d = sgS(p, vec2(-0.62, -0.02), vec2(0.62, -0.02), d); }
    else if (id < 65.5) { d = sgT(p, -tu0, -tu1, -tu2); d = sgS(p, vec2(-0.62, 0.02), vec2(0.62, 0.02), d); }
    else if (id < 66.5) {                // mercury
      d = sgR(p, vec2(0.0, 0.12), 0.28); d = min(d, sgA(p, vec2(0.0, 0.68), 0.24, 200.0, 140.0));
      d = sgS(p, vec2(0.0, -0.16), vec2(0.0, -0.9), d); d = sgS(p, vec2(-0.22, -0.55), vec2(0.22, -0.55), d);
    } else if (id < 67.5) {              // sulfur
      d = sgT(p, vec2(0.0, 0.88), vec2(-0.5, 0.0), vec2(0.5, 0.0));
      d = sgS(p, vec2(0.0, 0.0), vec2(0.0, -0.88), d); d = sgS(p, vec2(-0.3, -0.45), vec2(0.3, -0.45), d);
    } else { d = sgR(p, vec2(0.0), 0.6); d = sgS(p, vec2(-0.6, 0.0), vec2(0.6, 0.0), d); }   // salt
  } else if (id < 87.5) {                // ---- planets and zodiac
    if (id < 70.5) { d = sgR(p, vec2(0.0), 0.6); d = min(d, length(p) - 0.09); }                  // sun
    else if (id < 71.5) { d = min(sgA(p, vec2(0.0), 0.6, 56.3, 247.4), sgA(p, vec2(0.3, 0.0), 0.5, 86.2, 187.6)); }   // moon
    else if (id < 72.5) {                // mars
      d = sgR(p, vec2(-0.18, -0.18), 0.4);
      d = sgS(p, vec2(0.1, 0.1), vec2(0.65, 0.65), d); d = sgS(p, vec2(0.65, 0.65), vec2(0.3, 0.65), d); d = sgS(p, vec2(0.65, 0.65), vec2(0.65, 0.3), d);
    } else if (id < 73.5) {              // venus
      d = sgR(p, vec2(0.0, 0.3), 0.38); d = sgS(p, vec2(0.0, -0.08), vec2(0.0, -0.88), d); d = sgS(p, vec2(-0.26, -0.5), vec2(0.26, -0.5), d);
    } else if (id < 74.5) {              // jupiter
      d = sgA(p, vec2(-0.3, 0.38), 0.27, -60.0, 180.0);
      d = sgS(p, vec2(-0.165, 0.146), vec2(-0.55, -0.25), d); d = sgS(p, vec2(-0.6, -0.25), vec2(0.5, -0.25), d);
      d = sgS(p, vec2(0.22, 0.62), vec2(0.22, -0.85), d);
    } else if (id < 75.5) {              // saturn
      d = sdSeg(p, vec2(-0.2, 0.88), vec2(-0.2, -0.2)); d = sgS(p, vec2(-0.45, 0.58), vec2(0.05, 0.58), d);
      d = min(d, sgA(p, vec2(0.1, -0.2), 0.3, 0.0, 180.0));
      d = sgS(p, vec2(0.4, -0.2), vec2(0.28, -0.72), d); d = sgS(p, vec2(0.28, -0.72), vec2(0.45, -0.85), d);
    } else if (id < 76.5) {              // aries
      d = min(sgA(p, vec2(-0.3, 0.3), 0.3, 0.0, 200.0), sgA(p, vec2(0.3, 0.3), 0.3, -20.0, 200.0));
      d = sgS(p, vec2(0.0, 0.3), vec2(0.0, -0.8), d);
    } else if (id < 77.5) {              // taurus
      d = sgR(p, vec2(0.0, -0.25), 0.38); d = min(d, sgA(p, vec2(0.0, 0.62), 0.5, 200.0, 140.0));
    } else if (id < 78.5) {              // gemini
      d = sdSeg(p, vec2(-0.3, -0.55), vec2(-0.3, 0.55)); d = sgS(p, vec2(0.3, -0.55), vec2(0.3, 0.55), d);
      d = min(d, sgA(p, vec2(0.0, 1.6), 1.07, 246.0, 48.0)); d = min(d, sgA(p, vec2(0.0, -1.6), 1.07, 66.0, 48.0));
    } else if (id < 79.5) {              // cancer
      d = min(sgR(p, vec2(-0.42, 0.2), 0.17), sgR(p, vec2(0.42, -0.2), 0.17));
      d = min(d, sgA(p, vec2(0.0, -0.12), 0.56, 30.0, 120.0)); d = min(d, sgA(p, vec2(0.0, 0.12), 0.56, 210.0, 120.0));
    } else if (id < 80.5) {              // leo
      d = sgR(p, vec2(-0.42, -0.32), 0.2);
      d = sgS(p, vec2(-0.42, -0.12), vec2(-0.36, 0.12), d); d = min(d, sgA(p, vec2(0.0, 0.25), 0.38, -20.0, 220.0));
      d = sgS(p, vec2(0.357, 0.12), vec2(0.3, -0.5), d); d = min(d, sgA(p, vec2(0.5, -0.5), 0.2, 180.0, 160.0));
    } else if (id < 81.5 || (id > 82.5 && id < 83.5)) {   // virgo, scorpio: three humps
      d = min(sgA(p, vec2(-0.4, 0.3), 0.2, 0.0, 180.0), sgA(p, vec2(0.0, 0.3), 0.2, 0.0, 180.0));
      d = sgS(p, vec2(-0.6, 0.3), vec2(-0.6, -0.6), d); d = sgS(p, vec2(-0.2, 0.3), vec2(-0.2, -0.6), d);
      if (id < 81.5) {                   // virgo: loop and tail
        d = sgS(p, vec2(0.2, 0.3), vec2(0.2, -0.3), d); d = min(d, sgR(p, vec2(0.4, -0.3), 0.2));
        d = sgS(p, vec2(0.33, -0.49), vec2(0.12, -0.85), d);
      } else {                           // scorpio: arrow tail
        d = sgS(p, vec2(0.2, 0.3), vec2(0.2, -0.6), d); d = sgS(p, vec2(0.2, -0.6), vec2(0.62, -0.6), d);
        d = sgS(p, vec2(0.62, -0.6), vec2(0.48, -0.46), d); d = sgS(p, vec2(0.62, -0.6), vec2(0.48, -0.74), d);
      }
    } else if (id < 82.5) {              // libra
      d = sdSeg(p, vec2(-0.6, -0.4), vec2(0.6, -0.4));
      d = sgS(p, vec2(-0.6, 0.0), vec2(-0.26, 0.0), d); d = sgS(p, vec2(0.26, 0.0), vec2(0.6, 0.0), d);
      d = min(d, sgA(p, vec2(0.0, 0.15), 0.3, -30.0, 240.0));
    } else if (id < 84.5) {              // sagittarius
      d = sdSeg(p, vec2(-0.6, -0.6), vec2(0.6, 0.6));
      d = sgS(p, vec2(0.6, 0.6), vec2(0.15, 0.6), d); d = sgS(p, vec2(0.6, 0.6), vec2(0.6, 0.15), d);
      d = sgS(p, vec2(-0.38, 0.08), vec2(0.08, -0.38), d);
    } else if (id < 85.5) {              // capricorn
      d = sdSeg(p, vec2(-0.6, 0.45), vec2(-0.35, -0.35)); d = sgS(p, vec2(-0.35, -0.35), vec2(-0.1, 0.45), d);
      d = sgS(p, vec2(-0.1, 0.45), vec2(0.12, -0.3), d); d = min(d, sgR(p, vec2(0.32, -0.25), 0.2));
      d = sgS(p, vec2(0.16, -0.38), vec2(0.04, -0.78), d);
    } else if (id < 86.5) {              // aquarius: two zigzags
      for (int j = 0; j < 2; j++) {
        float y = 0.2 - 0.4 * float(j);
        for (int i = 0; i < 4; i++) {
          float x0 = -0.6 + 0.3 * float(i);
          float ya = mod(float(i), 2.0) < 0.5 ? y - 0.12 : y + 0.12, yb = mod(float(i), 2.0) < 0.5 ? y + 0.12 : y - 0.12;
          d = sgS(p, vec2(x0, ya), vec2(x0 + 0.3, yb), d);
        }
      }
    } else {                             // pisces
      d = min(sgA(p, vec2(-0.95, 0.0), 0.62, -55.0, 110.0), sgA(p, vec2(0.95, 0.0), 0.62, 125.0, 110.0));
      d = sgS(p, vec2(-0.5, 0.0), vec2(0.5, 0.0), d);
    }
  } else if (id < 99.5) {                // ---- music (the note head sits at the origin)
    vec2 hq = mat2(0.94, -0.34, 0.34, 0.94) * p;
    if (id < 90.5) { d = abs(sgE(hq, vec2(0.36, 0.24))); d = min(d, abs(sgE(mat2(0.8, 0.6, -0.6, 0.8) * p, vec2(0.17, 0.12)))); }   // whole
    else if (id < 91.5) { d = abs(sgE(hq, vec2(0.3, 0.2))); d = sgS(p, vec2(0.28, 0.06), vec2(0.28, 1.0), d); }               // half
    else if (id < 93.5) {                // quarter, eighth
      d = sgE(hq, vec2(0.3, 0.2)) - 0.02; d = sgS(p, vec2(0.28, 0.06), vec2(0.28, 1.0), d);
      if (id > 92.5) { d = sgS(p, vec2(0.28, 1.0), vec2(0.58, 0.68), d); d = sgS(p, vec2(0.58, 0.68), vec2(0.52, 0.4), d); }
    } else if (id < 94.5) {              // two beamed eighths
      d = min(sgE(mat2(0.94, -0.34, 0.34, 0.94) * (p - vec2(-0.35, 0.0)), vec2(0.27, 0.18)), sgE(mat2(0.94, -0.34, 0.34, 0.94) * (p - vec2(0.35, 0.25)), vec2(0.27, 0.18))) - 0.02;
      d = sgS(p, vec2(-0.1, 0.06), vec2(-0.1, 0.95), d); d = sgS(p, vec2(0.6, 0.31), vec2(0.6, 1.1), d);
      d = min(d, sdSeg(p, vec2(-0.1, 0.95), vec2(0.6, 1.1)) - 0.06);
    } else if (id < 95.5) {              // quarter rest
      d = sdSeg(p, vec2(-0.1, 0.65), vec2(0.15, 0.32)); d = sgS(p, vec2(0.15, 0.32), vec2(-0.1, 0.05), d);
      d = sgS(p, vec2(-0.1, 0.05), vec2(0.15, -0.22), d); d = min(d, sgA(p, vec2(0.02, -0.38), 0.15, 40.0, 210.0));
    } else if (id < 96.5) {              // treble clef
      d = sgA(p, vec2(0.0, -0.1), 0.3, 300.0, 330.0); d = min(d, sgA(p, vec2(0.02, -0.05), 0.14, 120.0, 250.0));
      d = sgS(p, vec2(0.05, -0.95), vec2(0.05, 0.85), d); d = min(d, sgA(p, vec2(-0.08, 0.72), 0.17, -80.0, 250.0));
      d = min(d, length(p - vec2(-0.14, -0.92)) - 0.09);
    } else if (id < 97.5) {              // bass clef
      d = min(sgA(p, vec2(-0.05, 0.12), 0.35, -40.0, 210.0), length(p - vec2(-0.33, 0.08)) - 0.1);
      d = sgS(p, vec2(0.218, -0.105), vec2(-0.35, -0.8), d);
      d = min(d, length(p - vec2(0.55, 0.3)) - 0.06); d = min(d, length(p - vec2(0.55, 0.0)) - 0.06);
    } else if (id < 98.5) {              // sharp
      d = sdSeg(p, vec2(-0.12, -0.6), vec2(-0.12, 0.6)); d = sgS(p, vec2(0.12, -0.6), vec2(0.12, 0.6), d);
      d = min(d, sdSeg(p, vec2(-0.35, 0.12), vec2(0.35, 0.3)) - 0.04); d = min(d, sdSeg(p, vec2(-0.35, -0.28), vec2(0.35, -0.1)) - 0.04);
    } else {                             // flat
      d = sdSeg(p, vec2(-0.15, 1.0), vec2(-0.15, -0.32)); d = min(d, sgA(p, vec2(-0.15, 0.0), 0.32, -90.0, 150.0));
    }
  } else if (id < 105.5) {               // ---- map signs
    if (id < 101.5) {                    // compass rose: an 8-point star
      for (int i = 0; i < 16; i++) {
        float a0 = float(i) * 22.5, a1 = a0 + 22.5;
        float r0 = mod(float(i), 2.0) < 0.5 ? (mod(float(i), 4.0) < 0.5 ? 0.95 : 0.55) : 0.16;
        float r1 = mod(float(i + 1), 2.0) < 0.5 ? (mod(float(i + 1), 4.0) < 0.5 ? 0.95 : 0.55) : 0.16;
        d = sgS(p, r0 * vec2(cos(a0 * DG), sin(a0 * DG)), r1 * vec2(cos(a1 * DG), sin(a1 * DG)), d);
      }
      d = sgS(p, vec2(-0.95, 0.0), vec2(0.95, 0.0), d); d = sgS(p, vec2(0.0, -0.95), vec2(0.0, 0.95), d);
      d = min(d, sgR(p, vec2(0.0), 0.68));
    } else if (id < 102.5) {             // mountains
      d = sdSeg(p, vec2(-0.95, -0.6), vec2(-0.35, 0.42)); d = sgS(p, vec2(-0.35, 0.42), vec2(0.02, -0.1), d);
      d = sgS(p, vec2(0.02, -0.1), vec2(0.4, 0.72), d); d = sgS(p, vec2(0.4, 0.72), vec2(0.95, -0.6), d);
      d = sgS(p, vec2(-0.95, -0.6), vec2(0.95, -0.6), d);
      d = sgS(p, vec2(0.22, 0.33), vec2(0.32, 0.24), d); d = sgS(p, vec2(0.32, 0.24), vec2(0.42, 0.34), d);
      d = sgS(p, vec2(0.42, 0.34), vec2(0.52, 0.24), d); d = sgS(p, vec2(0.52, 0.24), vec2(0.57, 0.3), d);
    } else if (id < 103.5) {             // pine tree
      d = sgT(p, vec2(0.0, 0.9), vec2(-0.38, 0.32), vec2(0.38, 0.32));
      d = min(d, sgT(p, vec2(0.0, 0.55), vec2(-0.55, -0.14), vec2(0.55, -0.14)));
      d = min(d, sgT(p, vec2(0.0, 0.14), vec2(-0.72, -0.6), vec2(0.72, -0.6)));
      d = sgS(p, vec2(0.0, -0.6), vec2(0.0, -0.92), d);
    } else if (id < 104.5) {             // round tree
      d = sgR(p, vec2(0.0, 0.25), 0.55); d = sgS(p, vec2(0.0, -0.3), vec2(0.0, -0.92), d);
      d = sgS(p, vec2(0.0, -0.05), vec2(0.2, 0.15), d);
    } else d = min(min(sgWave(p, 0.42, 0.25), sgWave(p, 0.0, 0.25)), sgWave(p, -0.42, 0.25));   // waves
  } else if (id < 111.5) {               // ---- sacred geometry
    if (id < 107.5) d = min(sgR(p, vec2(-0.25, 0.0), 0.5), sgR(p, vec2(0.25, 0.0), 0.5));          // vesica piscis
    else if (id < 108.5) {               // seed of life
      d = sgR(p, vec2(0.0), 0.33);
      for (int i = 0; i < 6; i++) { float a = float(i) * 60.0 * DG; d = min(d, sgR(p, 0.33 * vec2(cos(a), sin(a)), 0.33)); }
      d = min(d, sgR(p, vec2(0.0), 0.66));
    } else if (id < 109.5) {             // flower of life
      d = sgR(p, vec2(0.0), 0.22);
      for (int i = 0; i < 6; i++) {
        float a = float(i) * 60.0 * DG, b = a + 30.0 * DG;
        d = min(d, sgR(p, 0.22 * vec2(cos(a), sin(a)), 0.22));
        d = min(d, sgR(p, 0.44 * vec2(cos(a), sin(a)), 0.22));
        d = min(d, sgR(p, 0.381 * vec2(cos(b), sin(b)), 0.22));
      }
      d = min(d, sgR(p, vec2(0.0), 0.66));
    } else if (id < 110.5) {             // Metatron's cube
      for (int i = 0; i < 6; i++) {
        float a = (30.0 + float(i) * 60.0) * DG, a1 = a + 60.0 * DG, a2 = a + 120.0 * DG;
        vec2 o = 0.8 * vec2(cos(a), sin(a)), o1 = 0.8 * vec2(cos(a1), sin(a1)), o2 = 0.8 * vec2(cos(a2), sin(a2));
        vec2 m = 0.4 * vec2(cos(a), sin(a)), m1 = 0.4 * vec2(cos(a1), sin(a1)), m2 = 0.4 * vec2(cos(a2), sin(a2));
        d = sgS(p, o, o1, d); d = sgS(p, o, o2, d); d = sgS(p, m, m1, d); d = sgS(p, m, m2, d);
        d = sgS(p, o, -o, d); d = sgS(p, o, m1, d); d = sgS(p, o, m2, d);
        d = min(d, sgR(p, o, 0.12)); d = min(d, sgR(p, m, 0.12));
      }
      d = min(d, sgR(p, vec2(0.0), 0.12));
    } else {                             // three rings
      for (int i = 0; i < 3; i++) { float a = (90.0 + float(i) * 120.0) * DG; d = min(d, sgR(p, 0.28 * vec2(cos(a), sin(a)), 0.45)); }
    }
  } else if (id < 115.5) {               // ---- flowchart boxes
    if (id < 112.5) d = abs(sdBox(p, vec2(0.95, 0.55)));
    else if (id < 113.5) { d = sdSeg(p, vec2(-0.95, 0.0), vec2(0.0, 0.65)); d = sgS(p, vec2(0.0, 0.65), vec2(0.95, 0.0), d); d = sgS(p, vec2(0.95, 0.0), vec2(0.0, -0.65), d); d = sgS(p, vec2(0.0, -0.65), vec2(-0.95, 0.0), d); }
    else if (id < 114.5) d = abs(length(max(abs(p) - vec2(0.5, 0.0), 0.0)) - 0.45);
    else { d = sdSeg(p, vec2(-0.7, 0.5), vec2(0.95, 0.5)); d = sgS(p, vec2(0.95, 0.5), vec2(0.7, -0.5), d); d = sgS(p, vec2(0.7, -0.5), vec2(-0.95, -0.5), d); d = sgS(p, vec2(-0.95, -0.5), vec2(-0.7, 0.5), d); }
  } else {                               // ---- atom letters O N S H F
    if (id < 117.5) d = abs(sgE(p, vec2(0.32, 0.42)));
    else if (id < 118.5) { d = sdSeg(p, vec2(-0.3, -0.42), vec2(-0.3, 0.42)); d = sgS(p, vec2(-0.3, 0.42), vec2(0.3, -0.42), d); d = sgS(p, vec2(0.3, -0.42), vec2(0.3, 0.42), d); }
    else if (id < 119.5) d = min(sgA(p, vec2(0.0, 0.21), 0.21, 20.0, 250.0), sgA(p, vec2(0.0, -0.21), 0.21, 200.0, 250.0));
    else if (id < 120.5) { d = sdSeg(p, vec2(-0.3, -0.42), vec2(-0.3, 0.42)); d = sgS(p, vec2(0.3, -0.42), vec2(0.3, 0.42), d); d = sgS(p, vec2(-0.3, 0.0), vec2(0.3, 0.0), d); }
    else { d = sdSeg(p, vec2(-0.25, -0.42), vec2(-0.25, 0.42)); d = sgS(p, vec2(-0.25, 0.42), vec2(0.3, 0.42), d); d = sgS(p, vec2(-0.25, 0.02), vec2(0.2, 0.02), d); }
  }
  return d - th;
}
`;
