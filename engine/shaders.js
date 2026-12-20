// Kosmema — GLSL (WebGL1). Every stamp is one quad; its shape is a signed distance field evaluated per pixel,
// so edges are anti-aliased analytically and outlines are |d| bands of any width.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)
import { SYMBOLS_GLSL } from './symbols.glsl.js';

export const STAMP_VS = `
attribute vec4 a_pos;   // art pixels (x, y), height above the layer (px), upright (0/1)
attribute vec2 a_loc;   // shape space (shape radius = 1)
attribute vec4 a_col;   // rgb + alpha
attribute vec4 a_shp;   // shape id, outline width (shape units), fill alpha, shape param
attribute vec4 a_ex;    // pixels per shape unit, outline shade, aspect, sides / seed
attribute vec4 a_dec;   // pinstripe count, pinstripe gap (shape units), metal sheen, glow radius (shape units)
attribute vec2 a_ctr;   // stamp centre in art pixels (lens stamps)
uniform vec4 u_xf;      // clip = pos * xf.xy + xf.zw
// living animation (all off when u_an2.w = 0): every shape spins and pulses round its own centre, colors shimmer
uniform vec4 u_an;      // time (s), spin (rad/s), pulse amount, cycles per second
uniform vec4 u_an2;     // twinkle, hue shimmer (radians), out of step (0 = ripple from the centre, 1 = each its own), on
uniform vec3 u_an3;     // ripple centre (art pixels), ripple wavelength (pixels)
uniform float u_on3;    // 3D view: place on the layer plane in perspective
uniform mat4 u_mvp3;
uniform vec4 u_pl3;     // plane half width, half height, plane z, world units per art pixel
uniform vec2 u_art3;    // art size (px)
uniform vec2 u_obl;     // 2D: height shown as this offset per pixel of height
varying vec2 vL;
varying vec4 vC;
varying vec4 vS;
varying vec4 vE;
varying vec4 vD;
varying vec2 vP;
varying vec2 vQ;
vec3 hueRot(vec3 c, float a) {
  const vec3 k = vec3(0.57735);
  float ca = cos(a);
  return c * ca + cross(k, c) * sin(a) + k * dot(k, c) * (1.0 - ca);
}
void main() {
  vL = a_loc; vC = a_col; vS = a_shp; vE = a_ex; vD = a_dec; vQ = a_ctr;
  vec2 pos = a_pos.xy;
  if (u_an2.w > 0.5) {
    float h = fract(sin(dot(a_ctr, vec2(12.9898, 78.233))) * 43758.5453);
    float ph = mix(-length(a_ctr - u_an3.xy) / u_an3.z * 6.2831853, h * 6.2831853, u_an2.z);
    float tt = u_an.x * u_an.w * 6.2831853;
    float w = sin(tt + ph), w2 = sin(tt * 1.37 + h * 40.0);
    float isSh = abs(a_shp.x - 30.0) < 0.5 ? 0.0 : 1.0;          // lines don't spin or pulse
    float dir = a_ex.x < 0.0 ? -1.0 : 1.0;                         // mirrored copies turn the other way
    if (u_an2.z > 0.5 && h < 0.5) dir = -dir;
    float ang = isSh * u_an.y * u_an.x * dir, sc = 1.0 + isSh * u_an.z * w;
    vec2 d = (a_pos.xy - a_ctr) * sc;
    float c = cos(ang), s = sin(ang);
    pos = a_ctr + vec2(c * d.x - s * d.y, s * d.x + c * d.y);
    vC.rgb = clamp(hueRot(a_col.rgb, u_an2.y * w), 0.0, 1.0);
    vC.a = a_col.a * (1.0 - u_an2.x * (0.5 + 0.5 * w2));
  }
  vP = pos;
  if (u_on3 > 0.5) {
    vec2 d = pos - a_ctr;
    vec3 base = vec3((a_ctr.x / u_art3.x * 2.0 - 1.0) * u_pl3.x, (1.0 - a_ctr.y / u_art3.y * 2.0) * u_pl3.y, u_pl3.z + a_pos.z * u_pl3.w);
    vec3 off = a_pos.w > 0.5 ? vec3(d.x, 0.0, -d.y) : vec3(d.x, -d.y, 0.0);   // upright: stands off the plane
    gl_Position = u_mvp3 * vec4(base + off * u_pl3.w, 1.0);
  } else {
    pos += a_pos.z * u_obl;
    gl_Position = vec4(pos * u_xf.xy + u_xf.zw, 0.0, 1.0);
  }
}`;

export const STAMP_FS = `
precision highp float;
varying vec2 vL;
varying vec4 vC;
varying vec4 vS;
varying vec4 vE;
varying vec4 vD;
varying vec2 vP;
varying vec2 vQ;
uniform float u_pxs;    // extra pixel scale (view zoom for the overlay, 1 for the art layer)
uniform sampler2D u_photo;
uniform float u_lens;   // 0 off, 1 zoom, 2 shift, 3 mirror, 4 rotate, 5 invert, 6 kaleido, 7 swirl
uniform float u_lensAmt;
uniform vec4 u_pm;      // photo uv = canvas uv * pm.xy + pm.zw
uniform vec2 u_tres;    // size in pixels of the layer the stamp positions refer to
uniform float u_glow;   // glow strength for this stroke (0 = off)
uniform float u_a3;     // 3D view: opacity of this copy (layer repeats fade)
uniform vec4 u_fog3;    // 3D view: paper colour and how far this copy fades toward it
const float PI = 3.14159265;

float dot2(vec2 v) { return dot(v, v); }
float ndot(vec2 a, vec2 b) { return a.x * b.x - a.y * b.y; }
float sdSeg(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
  return length(pa - ba * h);
}
float sdBox(vec2 p, vec2 b) { vec2 q = abs(p) - b; return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0); }
// regular polygon, circumradius 1, a vertex pointing along +x
float sdNgon(vec2 p, float n) {
  float an = PI / n;
  float a = atan(p.y, p.x);
  float bn = abs(mod(a + an, 2.0 * an) - an);
  vec2 q = length(p) * vec2(cos(bn), sin(bn));
  vec2 nn = vec2(cos(an), sin(an));
  float d = sdSeg(q, vec2(1.0, 0.0), nn * cos(an));
  return dot(q, nn) < cos(an) ? -d : d;
}
// star: n points of radius 1, inner radius ri, a point along +x
float sdStar(vec2 p, float n, float ri) {
  float an = PI / n;
  float a = atan(p.y, p.x);
  float bn = mod(a + an, 2.0 * an) - an;
  vec2 q = length(p) * vec2(cos(bn), abs(sin(bn)));
  vec2 A = vec2(1.0, 0.0), B = ri * vec2(cos(an), sin(an));
  float d = sdSeg(q, A, B);
  vec2 e = B - A;
  float s = e.x * (q.y - A.y) - e.y * (q.x - A.x);   // > 0 on the inner side
  return s > 0.0 ? -d : d;
}
float sdRhombus(vec2 p, vec2 b) {
  p = abs(p);
  float h = clamp(ndot(b - 2.0 * p, b) / dot(b, b), -1.0, 1.0);
  float d = length(p - 0.5 * b * vec2(1.0 - h, 1.0 + h));
  return d * sign(p.x * b.y + p.y * b.x - b.x * b.y);
}
float sdCross(vec2 p, vec2 b) {
  p = abs(p); p = (p.y > p.x) ? p.yx : p.xy;
  vec2 q = p - b;
  float k = max(q.y, q.x);
  vec2 w = (k > 0.0) ? q : vec2(b.y - p.x, -k);
  return sign(k) * length(max(w, 0.0));
}
float sdHeart(vec2 p) {
  p.x = abs(p.x);
  if (p.y + p.x > 1.0) return sqrt(dot2(p - vec2(0.25, 0.75))) - sqrt(2.0) / 4.0;
  return sqrt(min(dot2(p - vec2(0.0, 1.0)), dot2(p - 0.5 * max(p.x + p.y, 0.0)))) * sign(p.x - p.y);
}
float sdArc(vec2 p, vec2 sc, float ra, float rb) {
  p.x = abs(p.x);
  return ((sc.y * p.x > sc.x * p.y) ? length(p - sc * ra) : abs(length(p) - ra)) - rb;
}
float sdMoon(vec2 p, float d, float ra, float rb) {
  p.y = abs(p.y);
  float a = (ra * ra - rb * rb + d * d) / (2.0 * d);
  float b = sqrt(max(ra * ra - a * a, 0.0));
  if (d * (p.x * b - p.y * a) > d * d * max(b - p.y, 0.0)) return length(p - vec2(a, b));
  return max(length(p) - ra, -(length(p - vec2(d, 0.0)) - rb));
}
float sdVesica(vec2 p, float r, float d) {
  p = abs(p);
  float b = sqrt(r * r - d * d);
  return ((p.y - b) * d > p.x * b) ? length(p - vec2(0.0, b)) : length(p - vec2(-d, 0.0)) - r;
}
float sdUnevenCapsule(vec2 p, float r1, float r2, float h) {
  p.x = abs(p.x);
  float b = (r1 - r2) / h;
  float a = sqrt(1.0 - b * b);
  float k = dot(p, vec2(-b, a));
  if (k < 0.0) return length(p) - r1;
  if (k > a * h) return length(p - vec2(0.0, h)) - r2;
  return dot(p, vec2(a, b)) - r1;
}

float sdTrapezoid(vec2 p, float r1, float r2, float he) {
  vec2 k1 = vec2(r2, he), k2 = vec2(r2 - r1, 2.0 * he);
  p.x = abs(p.x);
  vec2 ca = vec2(p.x - min(p.x, (p.y < 0.0) ? r1 : r2), abs(p.y) - he);
  vec2 cb = p - k1 + k2 * clamp(dot(k1 - p, k2) / dot2(k2), 0.0, 1.0);
  float s = (cb.x < 0.0 && ca.y < 0.0) ? -1.0 : 1.0;
  return s * sqrt(min(dot2(ca), dot2(cb)));
}
// stepped (setback) silhouette: n boxes standing on y = yb, each narrower and taller one ending higher
float sdSteps(vec2 p, float n, float w0, float taper, float yb, float yt) {
  float d = 1e5;
  for (int i = 0; i < 8; i++) {
    float fi = float(i);
    if (fi >= n) break;
    float w = w0 * (1.0 - taper * fi / n);
    float top = yb - (yb - yt) * (fi + 1.0) / n;
    float hh = 0.5 * (yb - top);
    d = min(d, sdBox(p - vec2(0.0, yb - hh), vec2(w, hh)));
  }
  return d;
}

// Art Deco motifs (local y points down, so "up" is -y)
float sdSunburst(vec2 p, float n, float k) {
  vec2 q = p - vec2(0.0, 0.5);
  float r = length(q);
  float a = atan(-q.y, q.x);                 // 0..PI over the upper half
  float st = PI / max(n, 3.0);
  float ai = clamp((floor(a / st) + 0.5) * st, 0.5 * st, PI - 0.5 * st);
  vec2 dir = vec2(cos(ai), -sin(ai));
  float al = dot(q, dir), pe = abs(q.x * dir.y - q.y * dir.x);
  float ray = length(vec2(pe, al - clamp(al, 0.36, 1.12))) - (0.025 + 0.05 * k) * (0.6 + al);
  float sun = max(r - 0.27, q.y);
  return max(min(ray, sun), q.y);
}
float sdFan(vec2 p, float n, float k) {
  vec2 q = p - vec2(0.0, 0.5);
  float r = length(q);
  float rings = max(n, 2.0);
  float sp = 1.1 / rings;
  float t = r / sp;
  float th = sp * (0.1 + 0.25 * k);
  float d = abs(t - floor(t + 0.5)) * sp - th;
  d = min(d, r - 0.5 * sp);                  // solid centre
  float a = atan(-q.y, q.x);
  float st = PI / (rings + 3.0);
  float ai = floor(a / st + 0.5) * st;
  d = min(d, max(r * abs(sin(a - ai)) - th * 0.6, max(q.y, r - 1.1)));   // ribs
  d = max(d, r - 1.1 - th);
  return max(d, q.y);
}
float sdChevrons(vec2 p, float n, float k) {
  float m = max(n, 2.0);
  float v = p.y - 0.75 * abs(p.x);           // apex up
  float sp = 1.5 / m;
  float t = (v + 1.05) / sp;
  float fill = 0.3 + 0.45 * k;
  float d = (abs(fract(t) - 0.5) - 0.5 * fill) * sp * 0.8;
  d = max(d, abs(p.x) - 0.92);
  return max(d, abs(v + 1.05 - 0.5 * m * sp) - 0.5 * m * sp);
}
float sdFountain(vec2 p, float n, float k) {
  vec2 q = vec2(abs(p.x), p.y);
  float th = 0.03 + 0.05 * k;
  float d = sdBox(p - vec2(0.0, 0.8), vec2(0.6, 0.12));            // basin
  d = min(d, sdSeg(p, vec2(0.0, 0.65), vec2(0.0, -0.95)) - th * 1.3);  // centre jet
  float m = max(n, 2.0);
  for (int i = 1; i < 8; i++) {
    float fi = float(i);
    if (fi > m) break;
    float rx = 0.45 * fi / m;                     // jets land further out ...
    float ry = 1.5 * (1.0 - 0.5 * fi / m);         // ... and the inner ones rise higher
    float sc = rx / ry;                             // ellipse rx × ry as a squashed circle
    vec2 e = vec2(q.x - rx, (q.y - 0.65) * sc);
    float le = max(length(e), 1e-4);
    float gm = length(vec2(e.x, e.y * sc)) / le;    // gradient length, for a true-ish distance
    float arc = abs(le - rx) / max(gm, 1e-3) - th;
    if (q.y > 0.65) arc = max(arc, q.y - 0.65);
    d = min(d, arc);
  }
  return d;
}
float sdBolt(vec2 p, float k) {
  float th = 0.1 + 0.14 * k;
  float d = sdSeg(p, vec2(0.35, -0.95), vec2(-0.22, -0.08));
  d = min(d, sdSeg(p, vec2(-0.22, -0.08), vec2(0.22, 0.02)));
  d = min(d, sdSeg(p, vec2(0.22, 0.02), vec2(-0.35, 0.95)));
  return d - th;
}
float sdColumn(vec2 p, float n, float k) {
  float body = sdBox(p, vec2(0.36, 0.82));
  float w = 0.72 / max(n, 2.0);
  float gx = abs(mod(p.x + 0.36, w) - 0.5 * w) - w * (0.12 + 0.18 * k);
  float groove = max(gx, abs(p.y) - 0.68);
  float d = max(body, -groove);
  d = min(d, sdBox(p - vec2(0.0, -0.88), vec2(0.5, 0.08)));
  d = min(d, sdBox(p - vec2(0.0, 0.88), vec2(0.5, 0.08)));
  return d;
}
// isometric cube seen from above: pointy-top hexagon edges plus the three inner edges from the centre
// (to the upper-left, upper-right and bottom corners), as a line drawing
float sdHexPt(vec2 p) { return sdNgon(vec2(-p.y, p.x) / 0.95, 6.0) * 0.95; }
float sdCube(vec2 p, float k) {
  float th = 0.035 + 0.12 * k;
  float d = abs(sdHexPt(p));
  d = min(d, sdSeg(p, vec2(0.0), vec2(-0.8227, -0.475)));
  d = min(d, sdSeg(p, vec2(0.0), vec2(0.8227, -0.475)));
  d = min(d, sdSeg(p, vec2(0.0), vec2(0.0, 0.95)));
  return d - th;
}
float sdLattice(vec2 p, float n, float k) {
  float outer = sdRhombus(p, vec2(0.95, 0.95));
  float s = max(n, 2.0) * 0.7;
  float u = (p.x + p.y) * s, v = (p.x - p.y) * s;
  float th = 0.04 + 0.08 * k;
  float lines = min(abs(fract(u) - 0.5), abs(fract(v) - 0.5)) / s * 0.707 - th;
  return min(max(lines, outer), abs(outer) - th);
}

// Electronic schematic symbols (ids 35-45), drawn as strokes of width 2·th. Leads run along x to ±0.97,
// so a wire meeting x = ±1 joins the symbol (the Circuit path routes its traces there).
float zz(vec2 p, vec2 a, vec2 b, float d) { return min(d, sdSeg(p, a, b)); }
float sdSchem(vec2 p, float id, float n, float k) {
  float th = 0.035 + 0.07 * k;
  float d = 1e5;
  vec2 L = vec2(-0.97, 0.0), R = vec2(0.97, 0.0);
  if (id < 35.5) {          // resistor: zigzag
    d = zz(p, L, vec2(-0.6, 0.0), d); d = zz(p, vec2(0.6, 0.0), R, d);
    d = zz(p, vec2(-0.6, 0.0), vec2(-0.5, 0.28), d); d = zz(p, vec2(-0.5, 0.28), vec2(-0.3, -0.28), d);
    d = zz(p, vec2(-0.3, -0.28), vec2(-0.1, 0.28), d); d = zz(p, vec2(-0.1, 0.28), vec2(0.1, -0.28), d);
    d = zz(p, vec2(0.1, -0.28), vec2(0.3, 0.28), d); d = zz(p, vec2(0.3, 0.28), vec2(0.5, -0.28), d);
    d = zz(p, vec2(0.5, -0.28), vec2(0.6, 0.0), d);
  } else if (id < 36.5) {   // capacitor: two plates
    d = zz(p, L, vec2(-0.13, 0.0), d); d = zz(p, vec2(0.13, 0.0), R, d);
    d = zz(p, vec2(-0.13, -0.5), vec2(-0.13, 0.5), d); d = zz(p, vec2(0.13, -0.5), vec2(0.13, 0.5), d);
  } else if (id < 37.5) {   // inductor: four humps
    d = zz(p, L, vec2(-0.6, 0.0), d); d = zz(p, vec2(0.6, 0.0), R, d);
    for (int i = 0; i < 4; i++) {
      vec2 q = p - vec2(-0.45 + 0.3 * float(i), 0.0);
      d = min(d, q.y >= 0.0 ? abs(length(q) - 0.15) : length(vec2(abs(q.x) - 0.15, q.y)));
    }
  } else if (id < 39.5) {   // diode, LED (diode + two light arrows)
    d = zz(p, L, vec2(-0.3, 0.0), d); d = zz(p, vec2(0.3, 0.0), R, d);
    d = zz(p, vec2(-0.3, -0.38), vec2(-0.3, 0.38), d); d = zz(p, vec2(-0.3, 0.38), vec2(0.3, 0.0), d);
    d = zz(p, vec2(-0.3, -0.38), vec2(0.3, 0.0), d); d = zz(p, vec2(0.3, -0.38), vec2(0.3, 0.38), d);
    if (id > 38.5) {
      for (int i = 0; i < 2; i++) {
        vec2 o = vec2(0.22 * float(i), 0.0);
        d = zz(p, vec2(-0.05, 0.42) + o, vec2(0.2, 0.67) + o, d);
        d = zz(p, vec2(0.2, 0.67) + o, vec2(0.06, 0.65) + o, d); d = zz(p, vec2(0.2, 0.67) + o, vec2(0.18, 0.53) + o, d);
      }
    }
  } else if (id < 40.5) {   // ground
    d = zz(p, L, vec2(0.0, 0.0), d);
    d = zz(p, vec2(0.0, -0.55), vec2(0.0, 0.55), d); d = zz(p, vec2(0.2, -0.35), vec2(0.2, 0.35), d);
    d = zz(p, vec2(0.4, -0.15), vec2(0.4, 0.15), d);
  } else if (id < 41.5) {   // transistor (NPN) in its circle
    d = abs(length(p - vec2(0.08, 0.0)) - 0.62);
    d = zz(p, L, vec2(-0.25, 0.0), d); d = zz(p, vec2(-0.25, -0.36), vec2(-0.25, 0.36), d);
    d = zz(p, vec2(-0.25, 0.15), vec2(0.35, 0.45), d); d = zz(p, vec2(0.35, 0.45), vec2(0.35, 0.95), d);
    d = zz(p, vec2(-0.25, -0.15), vec2(0.45, -0.45), d); d = zz(p, vec2(0.45, -0.45), vec2(0.45, 0.0), d);
    d = zz(p, vec2(0.45, 0.0), R, d);
    d = zz(p, vec2(0.3, -0.38), vec2(0.12, -0.39), d); d = zz(p, vec2(0.3, -0.38), vec2(0.21, -0.24), d);
  } else if (id < 42.5) {   // IC chip: body, notch, pins top and bottom (Sides = pins per side)
    d = abs(sdBox(p, vec2(0.58, 0.36)));
    vec2 q = p - vec2(-0.58, 0.0);
    d = min(d, q.x >= 0.0 ? abs(length(q) - 0.11) : 1e5);
    d = zz(p, L, vec2(-0.58, 0.0), d); d = zz(p, vec2(0.58, 0.0), R, d);
    float m = clamp(floor(n + 0.5), 2.0, 6.0);
    for (int i = 0; i < 6; i++) {
      float fi = float(i);
      if (fi >= m) break;
      float x = -0.58 + 1.16 * (fi + 0.5) / m;
      d = zz(p, vec2(x, 0.36), vec2(x, 0.62), d); d = zz(p, vec2(x, -0.36), vec2(x, -0.62), d);
    }
  } else if (id < 43.5) {   // op-amp
    d = zz(p, vec2(-0.5, 0.62), vec2(-0.5, -0.62), d); d = zz(p, vec2(-0.5, 0.62), vec2(0.62, 0.0), d);
    d = zz(p, vec2(-0.5, -0.62), vec2(0.62, 0.0), d); d = zz(p, vec2(0.62, 0.0), R, d);
    d = zz(p, L, vec2(-0.75, 0.0), d); d = zz(p, vec2(-0.75, 0.0), vec2(-0.75, 0.3), d); d = zz(p, vec2(-0.75, 0.3), vec2(-0.5, 0.3), d);
    d = zz(p, vec2(-0.5, -0.3), vec2(-0.75, -0.3), d); d = zz(p, vec2(-0.75, -0.3), vec2(-0.75, -0.6), d);
    d = zz(p, vec2(-0.42, 0.3), vec2(-0.26, 0.3), d); d = zz(p, vec2(-0.34, 0.22), vec2(-0.34, 0.38), d);
    d = zz(p, vec2(-0.42, -0.3), vec2(-0.26, -0.3), d);
  } else if (id < 44.5) {   // battery
    d = zz(p, L, vec2(-0.1, 0.0), d); d = zz(p, vec2(0.1, 0.0), R, d);
    d = zz(p, vec2(-0.1, -0.5), vec2(-0.1, 0.5), d); d = zz(p, vec2(0.1, -0.25), vec2(0.1, 0.25), d);
    d = zz(p, vec2(-0.42, 0.45), vec2(-0.26, 0.45), d); d = zz(p, vec2(-0.34, 0.37), vec2(-0.34, 0.53), d);
  } else {                  // switch
    d = zz(p, L, vec2(-0.41, 0.0), d); d = zz(p, vec2(0.41, 0.0), R, d);
    d = min(d, abs(length(p - vec2(-0.35, 0.0)) - 0.06)); d = min(d, abs(length(p - vec2(0.35, 0.0)) - 0.06));
    d = zz(p, vec2(-0.31, 0.04), vec2(0.3, 0.34), d);
  }
  return d - th;
}

${SYMBOLS_GLSL}
// id: 0 circle 1 square 2 rounded 3 polygon 4 star 5 sparkle 6 diamond 7 cross 8 heart 9 dome 10 arc 11 moon
//     12 leaf 13 flower 14 gear 15 spiral 16 dash 17 chevron 18 asterisk 19 drop 20 blob
//     Art Deco: 21 sunburst 22 fan 23 ziggurat 24 stepped arch 25 chevron stack 26 fountain 27 bolt 28 column
//     29 lattice 31 keystone 32 wedge 33 cube 34 cube faces; 30 segment
//     schematic: 35 resistor 36 capacitor 37 inductor 38 diode 39 LED 40 ground 41 transistor 42 IC chip 43 op-amp 44 battery 45 switch
float shapeSD(float id, vec2 p, float k, float n) {
  if (id < 0.5) return length(p) - 1.0;
  if (id < 1.5) return sdBox(p, vec2(0.8));
  if (id < 2.5) { float rr = 0.05 + 0.75 * k; return sdBox(p, vec2(0.8 - rr)) - rr; }
  if (id < 3.5) return sdNgon(p, max(n, 3.0));
  if (id < 4.5) return sdStar(p, max(n, 3.0), 0.85 - 0.7 * k);
  if (id < 5.5) return sdStar(p, 4.0, 0.32 - 0.22 * k);
  if (id < 6.5) return sdRhombus(p, vec2(1.0, 0.45 + 0.5 * k));
  if (id < 7.5) return sdCross(p, vec2(0.95, 0.12 + 0.4 * k));
  if (id < 8.5) { vec2 q = vec2(p.x, -p.y) / 1.6 + vec2(0.0, 0.55); return sdHeart(q) * 1.6; }
  if (id < 9.5) { vec2 q = p - vec2(0.0, 0.45); return max(length(q) - 1.0, q.y); }
  if (id < 10.5) { float ap = PI * (0.2 + 0.75 * k); return sdArc(vec2(p.x, -p.y), vec2(sin(ap), cos(ap)), 0.8, 0.16); }
  if (id < 11.5) return sdMoon(p, 0.15 + 0.7 * k, 1.0, 0.92);
  if (id < 12.5) return sdVesica(p.yx, 1.0, 0.25 + 0.6 * k);
  if (id < 13.5) {
    float a = atan(p.y, p.x), depth = 0.15 + 0.6 * k;
    float rr = 1.0 - depth * (0.5 - 0.5 * cos(max(n, 2.0) * a));
    return (length(p) - rr) * 0.75;
  }
  if (id < 14.5) {
    float a = atan(p.y, p.x), l = length(p);
    float rr = 0.8 + 0.16 * clamp(cos(max(n, 4.0) * a) * 3.0, -1.0, 1.0);
    return max((l - rr) * 0.8, -(l - 0.4 * k));
  }
  if (id < 15.5) {
    float T = 1.0 + 3.0 * k, l = length(p);
    float th = atan(p.y, p.x); if (th < 0.0) th += 2.0 * PI;
    float sp = 1.0 / T;
    float t = (l - sp * th / (2.0 * PI)) / sp;
    float d = abs(fract(t + 0.5) - 0.5) * sp - 0.22 * sp;
    return max(d, l - 1.0);
  }
  if (id < 16.5) { float h = 0.1 + 0.35 * k; vec2 q = vec2(max(abs(p.x) - (1.0 - h), 0.0), p.y); return length(q) - h; }
  if (id < 17.5) {
    float th = 0.1 + 0.25 * k;
    return min(sdSeg(p, vec2(-0.75, -0.55), vec2(0.45, 0.0)), sdSeg(p, vec2(-0.75, 0.55), vec2(0.45, 0.0))) - th;
  }
  if (id < 18.5) {
    float an = PI / max(n, 1.0);
    float a = atan(p.y, p.x);
    float bn = mod(a + an, 2.0 * an) - an;
    vec2 q = length(p) * vec2(cos(bn), sin(bn));
    float th = 0.06 + 0.2 * k;
    return length(vec2(q.x - clamp(q.x, 0.0, 1.0 - th), q.y)) - th;
  }
  if (id < 19.5) return sdUnevenCapsule(vec2(p.y, 0.42 - p.x), 0.55, 0.04 + 0.15 * k, 1.3);
  if (id < 20.5) {
    float a = atan(p.y, p.x), s = n;
    float w = 0.05 + 0.25 * k;
    float rr = 0.78 + w * (sin(3.0 * a + s * 6.2831) * 0.6 + sin(5.0 * a + s * 17.3) * 0.3 + sin(2.0 * a + s * 29.1) * 0.4);
    return (length(p) - rr) * 0.8;
  }
  if (id < 21.5) return sdSunburst(p, n, k);
  if (id < 22.5) return sdFan(p, n, k);
  if (id < 23.5) return sdSteps(p, max(n, 2.0), 0.95, 0.5 + 0.4 * k, 0.95, -0.95);
  if (id < 24.5) {
    float o = sdSteps(p, max(n, 2.0), 0.85, 0.45 + 0.3 * k, 0.95, -0.95);
    vec2 q = (p - vec2(0.0, 0.95)) / 0.6 + vec2(0.0, 0.95);
    return max(o, -sdSteps(q, max(n, 2.0), 0.85, 0.45 + 0.3 * k, 0.95, -0.95) * 0.6);
  }
  if (id < 25.5) return sdChevrons(p, n, k);
  if (id < 26.5) return sdFountain(p, n, k);
  if (id < 27.5) return sdBolt(p, k);
  if (id < 28.5) return sdColumn(p, n, k);
  if (id < 29.5) return sdLattice(p, n, k);
  if (id > 46.5) return sdSym(p, id, n, k);      // more symbols (symbols.glsl.js)
  if (id > 34.5) return sdSchem(p, id, n, k);   // electronic schematic symbols
  if (id > 33.5) return sdHexPt(p);   // solid cube; its three faces are shaded in main()
  if (id > 32.5) return sdCube(p, k);
  if (id > 31.5) {   // wedge / pie slice, apex at the centre, opening upward; detail = how wide
    float ap = PI * (0.08 + 0.85 * k);
    vec2 c = vec2(sin(ap), cos(ap));
    vec2 q = vec2(abs(p.x), -p.y);
    float l = length(q) - 1.0;
    float m = length(q - c * clamp(dot(q, c), 0.0, 1.0));
    return max(l, m * sign(c.y * q.x - c.x * q.y));
  }
  if (id > 30.5) return sdTrapezoid(vec2(p.x, -p.y), 0.42, 0.42 + 0.2 + 0.25 * k, 0.9);
  // segment (capsule) along x: half-length k in shape units, radius 1
  vec2 q = vec2(max(abs(p.x) - k, 0.0), p.y);
  return length(q) - 1.0;
}

void main() {
  float px = abs(vE.x) * u_pxs;
  float id = vS.x, wl = vS.y, fa = vS.z, k = vS.w;
  float asp = vE.z;
  vec2 p = vL;
  float dsc = 1.0;
  if (abs(asp - 1.0) > 0.001) { p.x /= asp; dsc = min(asp, 1.0); }
  float d = shapeSD(id, p, k, vE.w) * dsc;
  float fc = clamp(0.5 - d * px, 0.0, 1.0) * fa;
  float oc = 0.0;
  if (wl > 0.0) {   // one outline, or up to 4 parallel pinstripes stepping inward
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      if (fi >= max(vD.x, 1.0)) break;
      oc = max(oc, clamp(0.5 - (abs(d + fi * vD.y) - 0.5 * wl) * px, 0.0, 1.0));
    }
  }
  float a = oc + fc * (1.0 - oc);
  float ga = 0.0;
  if (u_glow > 0.0 && vD.w > 0.0) {   // soft halo outside whatever is painted (fill and / or outline)
    float de = 1e5;
    if (fa > 0.0) de = d;
    if (wl > 0.0) de = min(de, abs(d) - 0.5 * wl);
    if (de > 0.0) ga = u_glow * exp(-3.0 * de / vD.w);
  }
  if (a <= 0.0 && ga <= 0.004) discard;
  vec3 col = vC.rgb;
  vec3 fcol = col;
  bool lensOn = u_lens > 0.5 && (id < 29.5 || id > 30.5);
  if (lensOn) {   // lens stamp: the fill shows the photo, transformed around the stamp's centre (Fragment-style prisms)
    vec2 d = vP - vQ;
    float rpx = max(abs(vE.x), 1.0), amt = u_lensAmt;
    vec2 sp = vP;
    if (u_lens < 1.5) sp = vQ + d / (1.0 + 3.0 * amt);
    else if (u_lens < 2.5) sp = vP + vec2(0.766, -0.643) * amt * rpx * 1.6;
    else if (u_lens < 3.5) sp = vQ + vec2(-d.x, d.y) * (1.0 - 0.6 * amt);
    else if (u_lens < 4.5) { float an = amt * PI; sp = vQ + mat2(cos(an), sin(an), -sin(an), cos(an)) * d; }
    else if (u_lens < 5.5) sp = vQ + d * (1.0 - 0.7 * amt);
    else if (u_lens < 6.5) {
      float sec = PI / 3.0, an = atan(d.y, d.x);
      an = abs(mod(an, sec) - 0.5 * sec);
      sp = vQ + length(d) / (1.0 + 2.0 * amt) * vec2(cos(an), sin(an));
    } else {
      float an = amt * 4.0 * (1.0 - clamp(length(d) / rpx, 0.0, 1.0));
      sp = vQ + mat2(cos(an), sin(an), -sin(an), cos(an)) * d;
    }
    vec2 puv = clamp((sp / u_tres) * u_pm.xy + u_pm.zw, 0.0, 1.0);
    fcol = texture2D(u_photo, puv).rgb;
    if (u_lens > 4.5 && u_lens < 5.5) fcol = 1.0 - fcol;
  }
  if (id > 33.5 && id < 34.5) {   // cube faces: top light, left medium, right dark (detail = contrast)
    float an = atan(p.y, p.x);
    float sh = (an > -2.618 && an < -0.5236) ? 1.0 + 0.25 * k : (an > -0.5236 && an < 1.5708) ? 1.0 - 0.75 * (0.35 + 0.5 * k) : 1.0 - 0.4 * (0.35 + 0.5 * k);
    fcol = clamp(fcol * sh + (sh > 1.0 ? (sh - 1.0) * 0.5 : 0.0), 0.0, 1.0);
  }
  if (vD.z > 0.0) {   // metal: a soft vertical sheen with one bright band, in the shape's own frame
    float t = vL.y;
    float sheen = 0.62 + 0.38 * cos(t * 2.4 + 0.9);
    float spec = pow(max(0.0, cos((t + 0.35) * 4.0)), 12.0) * 0.55;
    col = mix(col, min(col * (0.35 + 0.9 * sheen) + spec, 1.0), vD.z);
    if (!lensOn) fcol = col;
  }
  vec3 pm = col * vE.y * oc + fcol * fc * (1.0 - oc);
  vec3 gcol = wl > 0.0 ? col * vE.y : fcol;
  pm += gcol * ga * (1.0 - a);
  a += ga * (1.0 - a);
  pm = mix(pm, u_fog3.rgb * a, u_fog3.a);
  gl_FragColor = vec4(pm, a) * (vC.a * u_a3);
}`;

// full-screen composite: paper colour, photo, art layer (premultiplied), pasteboard around it
export const VIEW_VS = `
attribute vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

export const VIEW_FS = `
precision highp float;
uniform sampler2D u_art;
uniform sampler2D u_photo;
uniform vec2 u_res;      // art size in pixels
uniform vec3 u_off;      // screen offset (x, y) and zoom
uniform float u_ch;      // screen: target height; render target: 0
uniform float u_yflip;   // screen: -1 (y down); render target: 1 (row 0 = top of the art)
uniform vec3 u_bg;
uniform float u_pa;      // photo opacity
uniform vec4 u_pm;       // photo uv = uv * pm.xy + pm.zw
uniform float u_hasPhoto;
uniform vec3 u_paste;
uniform float u_artOn;
uniform vec3 u_bg2;       // second paper colour (gradient)
uniform float u_bgMode;   // 0 solid, 1 top → bottom, 2 radial
uniform float u_grain;    // fine film grain
uniform float u_mottle;   // soft blotchy paper texture
float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), f.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), f.x), f.y);
}
void main() {
  vec2 s = vec2(gl_FragCoord.x, u_ch + u_yflip * gl_FragCoord.y);
  vec2 a = (s - u_off.xy) / u_off.z;
  vec2 uv = a / u_res;
  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) {
    vec2 dd = max(max(-a, a - u_res), 0.0) * u_off.z;
    float sh = exp(-length(dd) / 12.0) * 0.45;
    gl_FragColor = vec4(u_paste * (1.0 - sh), 1.0);
    return;
  }
  vec3 c = u_bg;
  if (u_bgMode > 0.5) {   // gradient paper: top → bottom, or centre → edge
    float t = u_bgMode < 1.5 ? uv.y : clamp(length((uv - 0.5) * vec2(u_res.x / u_res.y, 1.0) / max(u_res.x / u_res.y, 1.0)) * 1.414, 0.0, 1.0);
    c = mix(u_bg, u_bg2, t);
  }
  if (u_hasPhoto > 0.5 && u_pa > 0.0) c = mix(c, texture2D(u_photo, uv * u_pm.xy + u_pm.zw).rgb, u_pa);
  if (u_artOn > 0.5) {
    vec4 t;
    if (u_off.z < 0.9) {
      vec2 o = (0.3 / u_off.z) / u_res;
      t = 0.25 * (texture2D(u_art, uv + vec2(o.x, o.y)) + texture2D(u_art, uv + vec2(-o.x, o.y)) +
                  texture2D(u_art, uv + vec2(o.x, -o.y)) + texture2D(u_art, uv + vec2(-o.x, -o.y)));
    } else t = texture2D(u_art, uv);
    c = c * (1.0 - t.a) + t.rgb;
  }
  if (u_grain > 0.0 || u_mottle > 0.0) {   // texture tied to the canvas (uv), so every export size looks alike
    vec2 q = uv * vec2(u_res.x / min(u_res.x, u_res.y), u_res.y / min(u_res.x, u_res.y));
    float m = vnoise(q * 6.0) * 0.55 + vnoise(q * 17.0) * 0.3 + vnoise(q * 53.0) * 0.15;
    float sc = smoothstep(0.82, 0.98, vnoise(vec2(q.x * 3.0, q.y * 140.0))) * 0.5;   // faint scratches
    c *= 1.0 - u_mottle * (0.32 * (1.0 - m) + 0.18 * sc);
    c += (h21(q * 1400.0) - 0.5) * u_grain * 0.22;
  }
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;


// Blend pass: the stroke (drawn on its own transparent layer) over the art layer with a blend mode.
// Premultiplied W3C compositing: co = cs(1-ab) + cb(1-as) + as·ab·B(Cb, Cs), so over empty canvas a stroke paints as Normal.
export const BLEND_FS = `
precision highp float;
uniform sampler2D u_base;   // the art layer before this stroke
uniform sampler2D u_top;    // this stroke alone
uniform vec2 u_res;
uniform float u_op;         // opacity of the top image (a whole layer can be faded)
uniform float u_mode;       // 0 normal, 1 multiply 2 overlay 3 soft light 4 hard light 5 darken 6 lighten 7 difference 8 exclusion
                            // 9 color dodge 10 color burn 11 subtract 12 hue 13 saturation 14 color 15 luminosity 16 divide
                            // 17 screen 18 add (glow) — these two and normal are only used for whole layers
float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
vec3 clipColor(vec3 c) {
  float l = lum(c), n = min(min(c.r, c.g), c.b), x = max(max(c.r, c.g), c.b);
  if (n < 0.0) c = l + (c - l) * l / max(l - n, 1e-5);
  if (x > 1.0) c = l + (c - l) * (1.0 - l) / max(x - l, 1e-5);
  return c;
}
vec3 setLum(vec3 c, float l) { return clipColor(c + (l - lum(c))); }
float sat(vec3 c) { return max(max(c.r, c.g), c.b) - min(min(c.r, c.g), c.b); }
vec3 setSat(vec3 c, float s) {
  float mx = max(max(c.r, c.g), c.b), mn = min(min(c.r, c.g), c.b);
  return mx > mn ? (c - mn) * s / (mx - mn) : vec3(0.0);
}
float softL(float b, float s) {
  if (s <= 0.5) return b - (1.0 - 2.0 * s) * b * (1.0 - b);
  float d = b <= 0.25 ? ((16.0 * b - 12.0) * b + 4.0) * b : sqrt(b);
  return b + (2.0 * s - 1.0) * (d - b);
}
float hardL(float b, float s) { return s <= 0.5 ? b * 2.0 * s : 1.0 - (1.0 - b) * (1.0 - (2.0 * s - 1.0)); }
vec3 mix3(vec3 b, vec3 s) {
  if (u_mode < 0.5) return s;
  if (u_mode > 16.5) return u_mode < 17.5 ? b + s - b * s : min(b + s, 1.0);
  if (u_mode < 1.5) return b * s;
  if (u_mode < 2.5) return vec3(hardL(s.r, b.r), hardL(s.g, b.g), hardL(s.b, b.b));   // overlay = hard light, swapped
  if (u_mode < 3.5) return vec3(softL(b.r, s.r), softL(b.g, s.g), softL(b.b, s.b));
  if (u_mode < 4.5) return vec3(hardL(b.r, s.r), hardL(b.g, s.g), hardL(b.b, s.b));
  if (u_mode < 5.5) return min(b, s);
  if (u_mode < 6.5) return max(b, s);
  if (u_mode < 7.5) return abs(b - s);
  if (u_mode < 8.5) return b + s - 2.0 * b * s;
  if (u_mode < 9.5) return vec3(b.r <= 0.0 ? 0.0 : (s.r >= 1.0 ? 1.0 : min(1.0, b.r / (1.0 - s.r))),
                                b.g <= 0.0 ? 0.0 : (s.g >= 1.0 ? 1.0 : min(1.0, b.g / (1.0 - s.g))),
                                b.b <= 0.0 ? 0.0 : (s.b >= 1.0 ? 1.0 : min(1.0, b.b / (1.0 - s.b))));
  if (u_mode < 10.5) return vec3(b.r >= 1.0 ? 1.0 : (s.r <= 0.0 ? 0.0 : 1.0 - min(1.0, (1.0 - b.r) / s.r)),
                                 b.g >= 1.0 ? 1.0 : (s.g <= 0.0 ? 0.0 : 1.0 - min(1.0, (1.0 - b.g) / s.g)),
                                 b.b >= 1.0 ? 1.0 : (s.b <= 0.0 ? 0.0 : 1.0 - min(1.0, (1.0 - b.b) / s.b)));
  if (u_mode < 11.5) return max(b - s, 0.0);
  if (u_mode < 12.5) return setLum(setSat(s, sat(b)), lum(b));
  if (u_mode < 13.5) return setLum(setSat(b, sat(s)), lum(b));
  if (u_mode < 14.5) return setLum(s, lum(b));
  if (u_mode < 15.5) return setLum(b, lum(s));
  return min(b / max(s, vec3(1e-3)), 1.0);
}
void main() {
  vec2 uv = gl_FragCoord.xy / u_res;
  vec4 cb = texture2D(u_base, uv), cs = texture2D(u_top, uv) * u_op;
  float ab = cb.a, as = cs.a;
  vec3 B = ab > 0.0 ? cb.rgb / ab : vec3(0.0), S = as > 0.0 ? cs.rgb / as : vec3(0.0);
  vec3 c = cs.rgb * (1.0 - ab) + cb.rgb * (1.0 - as) + as * ab * clamp(mix3(B, S), 0.0, 1.0);
  gl_FragColor = vec4(c, as + ab - as * ab);
}`;


// 3D view: each layer (and its repeats) as a textured plane in perspective
export const PLANE_VS = `
attribute vec2 a_pos;
uniform mat4 u_mvp;
uniform vec2 u_half;     // half size of the plane (world units)
uniform vec3 u_pl;       // z, scale, turn (radians)
varying vec2 vUV;
void main() {
  vec2 p = a_pos * u_half * u_pl.y;
  float c = cos(u_pl.z), s = sin(u_pl.z);
  p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  vUV = vec2(a_pos.x * 0.5 + 0.5, 0.5 - a_pos.y * 0.5);   // the layer texture's row 0 is the top of the drawing
  gl_Position = u_mvp * vec4(p, u_pl.x, 1.0);
}`;
export const PLANE_FS = `
precision mediump float;
uniform sampler2D u_tex;
uniform float u_a;       // opacity
uniform vec3 u_fog;      // colour far planes fade toward (the paper)
uniform float u_fogK;
varying vec2 vUV;
void main() {
  vec4 c = texture2D(u_tex, vUV);   // premultiplied
  c.rgb = mix(c.rgb, u_fog * c.a, u_fogK);
  gl_FragColor = c * u_a;
}`;
