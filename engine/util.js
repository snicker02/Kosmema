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
  ['fuse', 'Fuse', 47], ['pot', 'Potentiometer', 48], ['crystal', 'Crystal', 49], ['lamp', 'Lamp', 50], ['speaker', 'Speaker', 51],
  ['antenna', 'Antenna', 52], ['motor', 'Motor', 53], ['transformer', 'Transformer', 54],
  ['and', 'AND gate', 55], ['or', 'OR gate', 56], ['not', 'NOT gate', 57], ['nand', 'NAND gate', 58], ['nor', 'NOR gate', 59],
  ['xor', 'XOR gate', 60], ['gates', 'Logic gates (mixed)', 61],
  ['fire', 'Fire △', 62], ['water', 'Water ▽', 63], ['air', 'Air', 64], ['earth', 'Earth', 65], ['mercury', 'Mercury ☿', 66],
  ['sulfur', 'Sulfur', 67], ['salt', 'Salt', 68], ['alchemy', 'Alchemy (mixed)', 69],
  ['sun', 'Sun ☉', 70], ['moon', 'Moon ☽', 71], ['mars', 'Mars ♂', 72], ['venus', 'Venus ♀', 73], ['jupiter', 'Jupiter ♃', 74], ['saturn', 'Saturn ♄', 75],
  ['aries', 'Aries ♈', 76], ['taurus', 'Taurus ♉', 77], ['gemini', 'Gemini ♊', 78], ['cancer', 'Cancer ♋', 79], ['leo', 'Leo ♌', 80],
  ['virgo', 'Virgo ♍', 81], ['libra', 'Libra ♎', 82], ['scorpio', 'Scorpio ♏', 83], ['sagittarius', 'Sagittarius ♐', 84],
  ['capricorn', 'Capricorn ♑', 85], ['aquarius', 'Aquarius ♒', 86], ['pisces', 'Pisces ♓', 87], ['zodiac', 'Zodiac (mixed)', 88],
  ['astro', 'Planets + zodiac (mixed)', 89],
  ['whole', 'Whole note', 90], ['half', 'Half note', 91], ['quarter', 'Quarter note', 92], ['eighth', 'Eighth note', 93],
  ['beamed', 'Beamed eighths', 94], ['rest', 'Quarter rest', 95], ['treble', 'Treble clef', 96], ['bass', 'Bass clef', 97],
  ['sharp', 'Sharp ♯', 98], ['flat', 'Flat ♭', 99], ['notes', 'Notes (mixed)', 100],
  ['compass', 'Compass rose', 101], ['mountains', 'Mountains', 102], ['pine', 'Pine tree', 103], ['tree', 'Round tree', 104],
  ['waves', 'Waves', 105], ['mapsigns', 'Map signs (mixed)', 106],
  ['vesica', 'Vesica piscis', 107], ['seed', 'Seed of life', 108], ['flowerlife', 'Flower of life', 109], ['metatron', "Metatron's cube", 110],
  ['rings3', 'Three rings', 111],
  ['process', 'Process box', 112], ['decision', 'Decision diamond', 113], ['terminal', 'Start / end', 114], ['data', 'Data (slanted)', 115],
  ['flowmix', 'Flowchart (mixed)', 116],
  ['atomO', 'Atom O', 117], ['atomN', 'Atom N', 118], ['atomS', 'Atom S', 119], ['atomH', 'Atom H', 120], ['atomF', 'Atom F', 121],
  ['none', 'None (lines only)', -1]
];
export const SHAPE_ID = Object.fromEntries(SHAPES.map((s) => [s[0], s[2]]));
export const SEGMENT_ID = 30;

// Shape groups for the Shape menus (by id range)
export const SHAPE_GROUPS = [
  ['Basic', 0, 20], ['Art Deco', 21, 34], ['Electronics', 35, 54], ['Logic gates', 55, 61], ['Alchemy', 62, 69],
  ['Astrology', 70, 89], ['Music', 90, 100], ['Map signs', 101, 106], ['Sacred geometry', 107, 111],
  ['Flowchart', 112, 116], ['Atoms', 117, 121]
];
// "mixed" shapes: a random member each stamp (repeats weight the common ones)
export const SHAPE_MIX = {
  46: [35, 35, 35, 36, 36, 37, 38, 39, 40, 41, 42, 42, 43, 44, 45, 47, 48, 49, 50, 51, 53, 54],
  61: [55, 56, 57, 58, 59, 60],
  69: [62, 63, 64, 65, 66, 67, 68],
  88: [76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87],
  89: [70, 71, 72, 73, 74, 75, 66, 76, 77, 78, 79, 80, 81, 82, 83, 84, 85, 86, 87],
  100: [91, 92, 92, 92, 93, 93, 94, 94, 95, 90, 98, 99],
  106: [101, 102, 102, 103, 103, 103, 104, 104, 105],
  116: [112, 112, 113, 114, 115]
};

// ───────── wallpaper groups ─────────
// The 17 plane symmetry groups. Each is a lattice (a, b) and a list of point operations about the lattice origin:
// p' = R(th)·M(p) + o, where M (when m) flips x. Translations by the lattice are added on top.
export const WALLPAPER = [
  ['p1', 'p1 — shifted copies only'], ['p2', 'p2 — half turns'], ['pm', 'pm — mirrors'], ['pg', 'pg — glides'],
  ['cm', 'cm — mirrors, offset rows'], ['pmm', 'pmm — mirrors both ways'], ['pmg', 'pmg — mirrors + glides'],
  ['pgg', 'pgg — glides both ways'], ['cmm', 'cmm — mirrors both ways, offset'], ['p4', 'p4 — quarter turns'],
  ['p4m', 'p4m — quarter turns + mirrors'], ['p4g', 'p4g — quarter turns + glides'], ['p3', 'p3 — third turns'],
  ['p3m1', 'p3m1 — third turns + mirrors'], ['p31m', 'p31m — third turns + mirrors (offset)'], ['p6', 'p6 — sixth turns'],
  ['p6m', 'p6m — sixth turns + mirrors']
];
export const WP_RECT = ['p1', 'p2', 'pm', 'pg', 'cm', 'pmm', 'pmg', 'pgg', 'cmm'];   // these take a cell aspect
export const WP_HEX = ['p3', 'p3m1', 'p31m', 'p6', 'p6m'];
export function wallpaperOps(group, L, asp) {
  const hex = WP_HEX.includes(group), sq = !hex && !WP_RECT.includes(group);
  const a = [L, 0], b = hex ? [L / 2, (L * Math.sqrt(3)) / 2] : [0, L * (sq ? 1 : asp)];
  const D = Math.PI / 180, half = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const op = (deg, m, o) => ({ th: deg * D, m, ox: o ? o[0] : 0, oy: o ? o[1] : 0 });
  const rots = (n, m, o) => Array.from({ length: n }, (_, k) => op((360 * k) / n, m, o));
  const centred = (list) => list.concat(list.map((p) => ({ th: p.th, m: p.m, ox: p.ox + half[0], oy: p.oy + half[1] })));
  let ops;
  switch (group) {
    case 'p2': ops = rots(2, false); break;
    case 'pm': ops = [op(0, false), op(0, true)]; break;
    case 'pg': ops = [op(0, false), op(0, true, [0, b[1] / 2])]; break;
    case 'cm': ops = centred([op(0, false), op(0, true)]); break;
    case 'pmm': ops = [op(0, false), op(0, true), op(180, false), op(180, true)]; break;
    case 'pmg': ops = [op(0, false), op(180, false), op(0, true, [L / 2, 0]), op(180, true, [L / 2, 0])]; break;
    case 'pgg': ops = [op(0, false), op(180, false), op(0, true, half), op(180, true, half)]; break;
    case 'cmm': ops = centred([op(0, false), op(0, true), op(180, false), op(180, true)]); break;
    case 'p4': ops = rots(4, false); break;
    case 'p4m': ops = rots(4, false).concat(rots(4, true)); break;
    case 'p4g': ops = rots(4, false).concat(rots(4, true, [L / 2, L / 2])); break;
    case 'p3': ops = rots(3, false); break;
    case 'p3m1': ops = rots(3, false).concat(rots(3, true)); break;
    case 'p31m': ops = rots(3, false).concat(rots(3, true).map((p) => ({ th: p.th + Math.PI, m: true, ox: 0, oy: 0 }))); break;   // R(θ+180°)·M: mirrors along the lattice vectors
    case 'p6': ops = rots(6, false); break;
    case 'p6m': ops = rots(6, false).concat(rots(6, true)); break;
    default: ops = [op(0, false)];
  }
  return { a, b, ops, hex, sq };
}
