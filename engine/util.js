// Kosmema — small shared helpers: seeded random numbers, colour conversion, the shape table.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

export function hexRgb(h) {
  h = String(h || '#000000');
  return [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];
}
export function rgbHex(c) {
  return '#' + c.map((v) => ('0' + Math.round(clamp(v, 0, 1) * 255).toString(16)).slice(-2)).join('');
}
export function rgbHsl([r, g, b]) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2;
  if (mx === mn) return [0, 0, l];
  const d = mx - mn, s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
  let h;
  if (mx === r) h = (g - b) / d + (g < b ? 6 : 0);
  else if (mx === g) h = (b - r) / d + 2;
  else h = (r - g) / d + 4;
  return [h / 6, s, l];
}
export function hslRgb([h, s, l]) {
  h = ((h % 1) + 1) % 1;
  if (s === 0) return [l, l, l];
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = (t) => {
    t = ((t % 1) + 1) % 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return [f(h + 1 / 3), f(h), f(h - 1 / 3)];
}

// shape table: name shown in the UI -> id used by the stamp shader
export const SHAPES = [
  ['circle', 'Circle', 0], ['square', 'Square', 1], ['rounded', 'Rounded square', 2], ['poly', 'Polygon', 3],
  ['star', 'Star', 4], ['sparkle', 'Sparkle', 5], ['diamond', 'Diamond', 6], ['cross', 'Cross', 7],
  ['heart', 'Heart', 8], ['dome', 'Dome', 9], ['arc', 'Arc', 10], ['moon', 'Moon', 11], ['leaf', 'Leaf', 12],
  ['flower', 'Flower', 13], ['gear', 'Gear', 14], ['spiral', 'Spiral', 15], ['dash', 'Dash', 16],
  ['chevron', 'Chevron', 17], ['asterisk', 'Asterisk', 18], ['drop', 'Drop', 19], ['blob', 'Blob', 20],
  ['sunburst', 'Deco sunburst', 21], ['fan', 'Deco fan / shell', 22], ['ziggurat', 'Deco ziggurat', 23],
  ['portal', 'Deco stepped arch', 24], ['chevrons', 'Deco chevron stack', 25], ['fountain', 'Deco fountain', 26],
  ['bolt', 'Deco lightning bolt', 27], ['column', 'Deco fluted column', 28], ['lattice', 'Deco lattice', 29],
  ['keystone', 'Deco keystone', 31], ['wedge', 'Wedge (pie slice)', 32], ['cube', 'Cube (isometric lines)', 33], ['cubeFaces', 'Cube (shaded faces)', 34],
  ['resistor', 'Resistor', 35], ['capacitor', 'Capacitor', 36], ['inductor', 'Inductor (coil)', 37], ['diode', 'Diode', 38],
  ['led', 'LED', 39], ['ground', 'Ground', 40], ['transistor', 'Transistor', 41], ['chip', 'IC chip', 42],
  ['opamp', 'Op-amp', 43], ['battery', 'Battery', 44], ['switch', 'Switch', 45], ['schematic', 'Schematic (mixed parts)', 46],
  ['none', 'None (lines only)', -1]
];
export const SHAPE_ID = Object.fromEntries(SHAPES.map((s) => [s[0], s[2]]));
export const SEGMENT_ID = 30;
