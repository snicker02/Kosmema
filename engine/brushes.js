// Kosmema — the brush library. A brush is a starting point: picking one resets the shape / stroke / dynamics
// settings to BRUSH_DEFAULTS and applies its own values. Colour, symmetry and canvas settings are left alone.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)

export const BRUSH_DEFAULTS = {
  shape: 'circle', path: 'stamp', spacing: 100, count: 1, nest: 0.7, twist: 0, stackY: 0, aspect: 1, sides: 5, sp: 0.5,
  size: 6, sizeJit: 0, outline: 3, stripes: 1, stripeGap: 1.5, lineW: 2, fill: false, fillA: 1, shade: 1, metal: 0,
  angle: 0, angleJit: 0, randAngle: false, follow: false, scatter: 0,
  grid: false, gridSize: 4, gridType: 'square', gridSpokes: 12, onePerCell: true, gridBig: 0,
  shape2: 'off', shape3: 'off', seqMode: 'order', lens: 'off', lensAmt: 0.5, drip: 0, dripLen: 2,
  angleStep: 0, fanAngle: 90, fanEdge: 'arc', circuitStyle: 'wire', circuitBranch: 0, recDepth: 0, recScale: 0.8, recTurn: 20, recKids: 0, recKidDepth: 2, recKidScale: 0.42, recKidDist: 1, recKidTwist: 0, treeDepth: 6, treeAngle: 25, treeRatio: 0.72, treeJit: 0.15, depthMode: 'flat', depthHeight: 0.15, depthSlices: 1, depthShrink: 1, depthTwist: 0, depthShade: 0.35, depthWaves: 3, depthJit: 0, upright: false, streakDir: 'follow', streakWJit: 0, radarRays: 0.35, rayW: 3, radarSnap: 0, streakLen: 8, streakCross: 0.3, streakMode: 'lines', glow: 0, glowSize: 1.5,
  spdSize: 0, spdWidth: 0, spdAlpha: 0, opacity: 1, reach: 10, density: 0.3, blend: 'normal'
};

export const CATEGORIES = ['Art Deco', 'Retro', 'Lens', 'Circles', 'Blocks', 'Triangles', 'Polygons', 'Stars', 'Lines', 'Webs', 'Organic', 'Mosaic', 'Neon', 'Circuit', 'Diagrams', 'Symbols', 'Recursion', '3D'];

const B = [];
const b = (cat, name, o) => B.push({ cat, name, id: (cat + '-' + name).toLowerCase().replace(/[^a-z0-9]+/g, '-'), set: o });
const F = { fill: true, outline: 0 };

// Art Deco (1920s–30s architecture). Brushes with sym: 'mirrorX' turn on left/right mirroring, the way facades are built;
// picking a brush without it turns that mirroring off again.
const M = { sym: 'mirrorX' };
b('Art Deco', 'Sunburst', { ...F, ...M, shape: 'sunburst', sides: 11, sp: 0.4, metal: 0.6, size: 14, spacing: 260 });
b('Art Deco', 'Rising suns', { ...F, shape: 'sunburst', sides: 9, sp: 0.3, metal: 0.5, size: 8, path: 'frieze', spacing: 105 });
b('Art Deco', 'Shell frieze', { ...F, shape: 'fan', sides: 4, sp: 0.4, path: 'frieze', size: 7, spacing: 96 });
b('Art Deco', 'Fans', { ...M, shape: 'fan', sides: 5, sp: 0.3, outline: 1.2, stripes: 2, stripeGap: 2, size: 10, spacing: 170 });
b('Art Deco', 'Ziggurat', { ...F, ...M, shape: 'ziggurat', sides: 5, sp: 0.4, metal: 0.5, size: 16, spacing: 300 });
b('Art Deco', 'Setback tower', { ...M, shape: 'square', aspect: 0.5, fill: true, outline: 1, shade: 0.5, count: 5, nest: 0.8, stackY: 1, size: 12, spacing: 300 });
b('Art Deco', 'Portal', { ...M, shape: 'portal', sides: 4, sp: 0.4, fill: true, outline: 1.2, stripes: 2, stripeGap: 1.6, shade: 1.4, metal: 0.4, size: 16, spacing: 320 });
b('Art Deco', 'Crown', { ...M, shape: 'fan', sides: 5, sp: 0.2, fill: true, fillA: 0.25, outline: 1.4, stripes: 2, count: 3, nest: 0.72, stackY: 0.55, size: 14, spacing: 320 });
b('Art Deco', 'Chevron band', { ...F, shape: 'chevrons', sides: 4, sp: 0.4, path: 'frieze', size: 7, spacing: 100 });
b('Art Deco', 'Fountain', { ...F, ...M, shape: 'fountain', sides: 4, sp: 0.4, metal: 0.5, size: 14, spacing: 300 });
b('Art Deco', 'Bolts', { ...F, ...M, shape: 'bolt', sp: 0.3, size: 7, spacing: 170 });
b('Art Deco', 'Colonnade', { ...F, shape: 'column', sides: 5, sp: 0.4, metal: 0.6, path: 'frieze', size: 12, spacing: 115 });
b('Art Deco', 'Grille', { shape: 'lattice', sides: 4, sp: 0.3, outline: 0, fill: true, grid: true, gridSize: 6, size: 6.2 });
b('Art Deco', 'Keystones', { shape: 'keystone', sp: 0.4, fill: true, outline: 1.2, shade: 0.5, stripes: 2, path: 'frieze', size: 7, spacing: 115 });
b('Art Deco', 'Deco frame', { ...F, shape: 'sunburst', sides: 7, sp: 0.4, metal: 0.5, path: 'frame', lineW: 1.5, count: 3, stripeGap: 1.5, size: 5 });
b('Art Deco', 'Speed lines', { shape: 'none', path: 'speed', lineW: 1.3, stripes: 3, stripeGap: 1, spacing: 20 });
b('Art Deco', 'Inlay rings', { ...M, outline: 1, stripes: 4, stripeGap: 2, fill: true, fillA: 0.18, metal: 0.8, spacing: 160, size: 9 });
b('Art Deco', 'Jewel chain', { ...F, shape: 'diamond', shape2: 'circle', shape3: 'sparkle', sp: 0.35, metal: 0.55, path: 'chain', lineW: 1, spacing: 150, size: 5 });
b('Art Deco', 'Diamond inlay', { ...M, shape: 'diamond', sp: 0.3, outline: 1.2, stripes: 3, stripeGap: 1.6, fill: true, fillA: 0.15, metal: 0.6, spacing: 170, size: 9 });

// Retro: big translucent geometry layered at isometric angles (draw with the Straight guide at 30° snap)
const RT = { fill: true, outline: 0, opacity: 1 };
b('Retro', 'Big shards', { ...RT, shape: 'poly', sides: 3, fillA: 0.55, angle: 30, size: 32, sizeJit: 0.35, spacing: 260 });
b('Retro', 'Glass panes', { ...RT, shape: 'square', aspect: 0.6, fillA: 0.45, angle: 30, size: 26, sizeJit: 0.4, spacing: 220 });
b('Retro', 'Long bars', { ...RT, shape: 'square', aspect: 5, follow: true, fillA: 0.7, size: 6, spacing: 140 });
b('Retro', 'Thin rails', { shape: 'none', path: 'speed', lineW: 2.2, stripes: 3, stripeGap: 2.5, opacity: 0.8, spacing: 20, size: 6 });
b('Retro', 'Rings', { fill: false, outline: 9, size: 16, sizeJit: 0.3, spacing: 300 });
b('Retro', 'Bead rods', { ...RT, shape: 'circle', path: 'chain', lineW: 3, size: 5, spacing: 600 });
b('Retro', 'Radar web', { shape: 'none', path: 'radar', lineW: 2.2, radarRays: 0.45, rayW: 3.5, radarSnap: 6, opacity: 0.9, spacing: 50, size: 6 });
b('Retro', 'Wedges', { ...RT, shape: 'wedge', sp: 0.15, fillA: 0.75, outline: 0, randAngle: true, sizeJit: 0.4, spacing: 200, size: 14 });
b('Retro', 'Diamond frames', { shape: 'square', angle: 45, outline: 5, fill: false, count: 2, nest: 0.62, sizeJit: 0.5, scatter: 1, opacity: 0.85, spacing: 120, size: 5 });
b('Retro', 'Box rails', { shape: 'none', path: 'streak', streakMode: 'ladder', streakLen: 9, streakCross: 0.45, lineW: 3, angle: 0, opacity: 0.95, spacing: 200, size: 8 });
b('Retro', 'Iso cubes', { ...RT, shape: 'cubeFaces', sp: 0.5, fillA: 0.9, grid: true, gridType: 'hex', gridSize: 6, size: 7.3 });
b('Retro', 'Iso faces', { ...RT, shape: 'diamond', sp: 0.2, fillA: 0.55, randAngle: true, angleStep: 60, sizeJit: 0.45, spacing: 200, size: 22 });
b('Retro', 'Iso shards', { ...RT, shape: 'poly', sides: 3, fillA: 0.6, randAngle: true, angleStep: 60, sizeJit: 0.5, scatter: 0.5, spacing: 200, size: 24 });
b('Retro', 'Iso slabs', { ...RT, shape: 'square', aspect: 3.5, fillA: 0.6, randAngle: true, angleStep: 60, sizeJit: 0.5, spacing: 180, size: 9 });
b('Retro', 'Orange scaffold', { shape: 'none', path: 'streak', streakDir: 'random', angleStep: 45, streakMode: 'lines', streakLen: 8, streakCross: 0.7, streakWJit: 1, lineW: 5, opacity: 0.7, spacing: 60, size: 7 });
b('Retro', 'Drip shards', { ...RT, shape: 'poly', sides: 3, fillA: 0.85, angle: 30, size: 18, sizeJit: 0.4, spacing: 220, drip: 0.7, dripLen: 3 });
b('Retro', 'Drippy dots', { ...RT, size: 5, sizeJit: 0.5, scatter: 0.6, spacing: 160, drip: 0.6, dripLen: 4 });

// Lens (Fragment-style): the fill shows the photo, transformed inside each shape. Load a photo to see it.
const LF = { fill: true, fillA: 1, outline: 1, shade: 1.4 };
b('Lens', 'Prisms', { ...LF, shape: 'diamond', sp: 0.4, lens: 'shift', lensAmt: 0.5, randAngle: true, sizeJit: 0.4, scatter: 0.6, spacing: 120, size: 9 });
b('Lens', 'Lens circles', { ...LF, lens: 'zoom', lensAmt: 0.6, outline: 1.5, spacing: 130, size: 10 });
b('Lens', 'Mirror tiles', { ...LF, shape: 'square', lens: 'mirror', lensAmt: 0.2, grid: true, gridSize: 8, size: 10 });
b('Lens', 'Negative stars', { ...LF, shape: 'star', sides: 5, sp: 0.5, lens: 'invert', lensAmt: 0.3, randAngle: true, spacing: 140, size: 9 });
b('Lens', 'Kaleido gems', { ...LF, shape: 'poly', sides: 6, angle: 30, lens: 'kaleido', lensAmt: 0.3, grid: true, gridType: 'hex', gridSize: 8, size: 9.5 });
b('Lens', 'Swirls', { ...LF, outline: 0, lens: 'swirl', lensAmt: 0.7, sizeJit: 0.5, spacing: 150, size: 10 });
b('Lens', 'Turned shards', { ...LF, shape: 'poly', sides: 3, outline: 0.8, lens: 'rotate', lensAmt: 0.5, randAngle: true, scatter: 0.8, sizeJit: 0.5, spacing: 110, size: 9 });
b('Lens', 'Prism frieze', { ...LF, shape: 'chevrons', sides: 3, sp: 0.6, lens: 'shift', lensAmt: 0.35, path: 'frieze', spacing: 100, size: 9 });

// Circles
b('Circles', 'Dots', { ...F, spacing: 150 });
b('Circles', 'Rings', { outline: 3, spacing: 80 });
b('Circles', 'Concentric', { outline: 2, count: 4, nest: 0.72, spacing: 140 });
b('Circles', 'Bubbles', { outline: 2, fill: true, fillA: 0.15, sizeJit: 0.7, scatter: 1.2, spacing: 120 });
b('Circles', 'Pearl chain', { ...F, path: 'chain', lineW: 1.5, spacing: 160 });
b('Circles', 'Speed dots', { ...F, spdSize: 1, spacing: 120 });
b('Circles', 'Soap', { outline: 1.5, fill: true, fillA: 0.08, count: 2, nest: 0.85, sizeJit: 0.5, scatter: 0.8, spacing: 110 });
b('Circles', 'Orbits', { outline: 1, count: 6, nest: 0.82, spacing: 300, sizeJit: 0.3 });
b('Circles', 'Confetti', { ...F, size: 2.5, sizeJit: 0.8, scatter: 3, spacing: 70 });
b('Circles', 'Slinky', { outline: 1.5, aspect: 0.45, follow: true, spacing: 14 });
b('Circles', 'Beads', { ...F, shape2: 'diamond', path: 'chain', lineW: 1, sp: 0.4, spacing: 140, size: 4 });
b('Circles', 'Target', { ...F, count: 5, nest: 0.78, shade: 1, spacing: 220 });

// Blocks
b('Blocks', 'Blocks', { ...F, shape: 'square', spacing: 110 });
b('Blocks', 'Boxes', { shape: 'square', outline: 3, spacing: 90 });
b('Blocks', 'Tumble', { shape: 'square', outline: 2, randAngle: true, sizeJit: 0.5, scatter: 0.6 });
b('Blocks', 'Nested', { shape: 'square', outline: 2, count: 4, nest: 0.7, spacing: 160 });
b('Blocks', 'Twisted', { shape: 'square', outline: 1.5, count: 6, nest: 0.82, twist: 12, spacing: 200 });
b('Blocks', 'Tiles', { ...F, shape: 'rounded', sp: 0.4, spacing: 115 });
b('Blocks', 'Bricks', { shape: 'square', fill: true, outline: 1.5, shade: 0.5, aspect: 2, follow: true, spacing: 105 });
b('Blocks', 'Cards', { shape: 'square', fill: true, fillA: 0.6, outline: 1, aspect: 0.35, follow: true, spacing: 40 });
b('Blocks', 'Frames', { shape: 'square', outline: 4, follow: true, spacing: 25 });
b('Blocks', 'Pillows', { shape: 'rounded', sp: 0.9, fill: true, outline: 2, shade: 0.55, randAngle: true, sizeJit: 0.4 });

// Triangles
b('Triangles', 'Triangles', { ...F, shape: 'poly', sides: 3, follow: true, spacing: 110 });
b('Triangles', 'Arrows', { ...F, shape: 'poly', sides: 3, aspect: 1.6, follow: true, spacing: 120 });
b('Triangles', 'Shards', { shape: 'poly', sides: 3, fill: true, fillA: 0.7, outline: 1, randAngle: true, sizeJit: 0.7, scatter: 1 });
b('Triangles', 'Pyramid', { shape: 'poly', sides: 3, outline: 2, count: 4, nest: 0.65, angle: -90, spacing: 150 });
b('Triangles', 'Fractal', { shape: 'poly', sides: 3, fill: true, fillA: 0.3, outline: 1.5, count: 3, nest: 0.5, twist: 180, spacing: 140 });
b('Triangles', 'Ribbon', { shape: 'poly', sides: 3, fill: true, fillA: 0.5, outline: 1, aspect: 0.5, follow: true, angle: 90, spacing: 30 });
b('Triangles', 'Teeth', { ...F, shape: 'poly', sides: 3, follow: true, angle: -90, spacing: 60 });
b('Triangles', 'Kites', { shape: 'diamond', sp: 0.2, fill: true, outline: 1.5, shade: 0.5, follow: true, spacing: 120 });

// Polygons
b('Polygons', 'Cubes', { ...F, shape: 'cube', sp: 0.2, spacing: 180, size: 12 });
b('Polygons', 'Shaded cubes', { ...F, shape: 'cubeFaces', sp: 0.5, sizeJit: 0.4, spacing: 160, size: 12 });
b('Polygons', 'Cube rings', { shape: 'cube', sp: 0.42, count: 2, nest: 0.5, fill: true, fillA: 1, outline: 0, spacing: 150, size: 14 });
b('Polygons', 'Cube grid', { ...F, shape: 'cube', sp: 0.12, grid: true, gridType: 'hex', gridSize: 7, size: 8.1, angle: 0 });
b('Polygons', 'Hex trail', { shape: 'poly', sides: 6, angle: 0, outline: 2.4, spacing: 40, size: 20, sizeJit: 0.06 });
b('Polygons', 'Double hex trail', { shape: 'poly', sides: 6, angle: 0, outline: 2.2, count: 2, nest: 0.94, spacing: 35, size: 19, sizeJit: 0.05 });
b('Polygons', 'Hex glass', { ...F, shape: 'poly', sides: 6, angle: 0, opacity: 0.3, spacing: 40, size: 20, sizeJit: 0.06 });
b('Polygons', 'Hexes', { ...F, shape: 'poly', sides: 6, spacing: 100 });
b('Polygons', 'Pentagons', { shape: 'poly', sides: 5, outline: 2, randAngle: true, spacing: 110 });
b('Polygons', 'Octagons', { shape: 'poly', sides: 8, fill: true, fillA: 0.5, outline: 1.5 });
b('Polygons', 'Diamonds', { ...F, shape: 'diamond', sp: 0.4, spacing: 110 });
b('Polygons', 'Diamond chain', { shape: 'diamond', sp: 0.3, outline: 1.5, path: 'chain', lineW: 1, follow: true, spacing: 150 });
b('Polygons', 'Crystal', { shape: 'poly', sides: 6, outline: 1.5, count: 3, nest: 0.6, twist: 30, spacing: 150 });
b('Polygons', 'Nested hex', { shape: 'poly', sides: 6, outline: 1.5, count: 5, nest: 0.75, spacing: 180 });
b('Polygons', 'Gears', { ...F, shape: 'gear', sides: 10, sp: 0.5, randAngle: true, spacing: 120 });
b('Polygons', 'Crosses', { ...F, shape: 'cross', sp: 0.3, randAngle: true, sizeJit: 0.4, spacing: 120 });
b('Polygons', 'Domes', { ...F, shape: 'dome', follow: true, spacing: 70 });

// Stars
b('Stars', 'Stars', { ...F, shape: 'star', sides: 5, sp: 0.5, randAngle: true, sizeJit: 0.5, scatter: 0.8, spacing: 140 });
b('Stars', 'Starburst', { ...F, shape: 'star', sides: 12, sp: 0.75, spacing: 130 });
b('Stars', 'Sparkles', { ...F, shape: 'sparkle', sp: 0.4, sizeJit: 0.8, scatter: 1.5, spacing: 160 });
b('Stars', 'Outlines', { shape: 'star', sides: 5, sp: 0.5, outline: 2 });
b('Stars', 'Compass', { shape: 'star', sides: 4, sp: 0.7, fill: true, fillA: 0.7, outline: 1, count: 2, nest: 0.6, twist: 45, spacing: 150 });
b('Stars', 'Asterisks', { shape: 'asterisk', sides: 6, sp: 0.2, randAngle: true, spacing: 110 });
b('Stars', 'Snowflakes', { shape: 'asterisk', sides: 6, sp: 0.1, count: 2, nest: 0.5, twist: 30, sizeJit: 0.5, scatter: 0.8, spacing: 160 });
b('Stars', 'Star chain', { ...F, shape: 'star', sides: 5, sp: 0.5, path: 'chain', lineW: 1, spacing: 150 });
b('Stars', 'Nested stars', { shape: 'star', sides: 6, sp: 0.5, outline: 1.5, count: 4, nest: 0.7, twist: 15, spacing: 170 });
b('Stars', 'Star & dot', { ...F, shape: 'star', sides: 5, sp: 0.5, shape2: 'circle', spacing: 150 });
b('Stars', 'Pinwheel', { shape: 'star', sides: 8, sp: 0.6, fill: true, outline: 1, shade: 0.4, count: 3, nest: 0.7, twist: 22.5, spacing: 150 });

// Lines
b('Lines', 'Line', { shape: 'none', path: 'chain', lineW: 3, spacing: 25 });
b('Lines', 'Speed line', { shape: 'none', path: 'chain', lineW: 3, spdWidth: 1, spacing: 20 });
b('Lines', 'Hatch', { ...F, shape: 'dash', sp: 0.05, follow: true, angle: 90, spacing: 30 });
b('Lines', 'Cross hatch', { shape: 'asterisk', sides: 2, sp: 0.05, follow: true, angle: 45, spacing: 40 });
b('Lines', 'Dashes', { ...F, shape: 'dash', sp: 0.3, follow: true, spacing: 160 });
b('Lines', 'Rays', { shape: 'none', path: 'rays', lineW: 1, spacing: 30 });
b('Lines', 'Ray dots', { ...F, size: 1.5, path: 'rays', lineW: 0.7, spacing: 300 });
b('Lines', 'Chevrons', { ...F, shape: 'chevron', sp: 0.3, follow: true, spacing: 70 });
b('Lines', 'Polyline', { ...F, size: 2.2, path: 'poly', lineW: 3 });
b('Lines', 'Polyline boxes', { shape: 'square', outline: 2, size: 3, path: 'poly', lineW: 2 });
b('Lines', 'Echo burst', { shape: 'none', path: 'echo', lineW: 1, spacing: 40 });
b('Lines', 'Echo dots', { ...F, size: 1.5, path: 'echo', lineW: 0.8, spacing: 120 });
b('Lines', 'Radiating', { ...F, size: 2, path: 'rays', lineW: 1.2, spacing: 60 });
b('Lines', 'Radial arcs', { ...F, shape: 'arc', sp: 0.6, follow: true, angle: 90, path: 'chain', lineW: 1, spacing: 120, size: 7 });
b('Lines', 'Dot dash', { ...F, shape: 'dash', shape2: 'circle', shape3: 'none', sp: 0.25, follow: true, spacing: 130, size: 4 });
b('Lines', 'Long lines', { shape: 'none', path: 'streak', streakMode: 'lines', streakLen: 10, streakCross: 0.35, lineW: 1.4, spacing: 160, size: 6 });
b('Lines', 'Streaks', { shape: 'none', path: 'streak', streakMode: 'lines', streakLen: 16, streakCross: 0, lineW: 2.2, sizeJit: 0.3, scatter: 1.2, spacing: 90, size: 6 });
b('Lines', 'Blueprint', { shape: 'none', path: 'streak', streakMode: 'lines', streakLen: 22, streakCross: 0.5, lineW: 0.7, opacity: 0.8, spacing: 120, size: 6 });
b('Lines', 'Ladders', { shape: 'none', path: 'streak', streakMode: 'ladder', streakLen: 8, streakCross: 0.35, lineW: 2.6, spacing: 220, size: 7 });
b('Lines', 'Ladder bundle', { shape: 'none', path: 'streak', streakMode: 'ladder', streakLen: 12, streakCross: 0, lineW: 1.8, scatter: 0.6, sizeJit: 0.4, spacing: 120, size: 6 });
b('Lines', 'Skyline needles', { shape: 'none', path: 'streak', streakMode: 'rise', streakLen: 16, lineW: 2.2, opacity: 0.9, spacing: 35, size: 6 });
b('Lines', 'Light fan', { ...F, shape: 'wedge', sp: 0.02, path: 'rays', lineW: 0, opacity: 0.13, blend: 'screen', spacing: 70, size: 6 });
b('Lines', 'Radial arcs', { shape: 'none', path: 'fan', fanAngle: 80, lineW: 1.2, spacing: 60, size: 6 });
b('Lines', 'Wide arcs', { shape: 'none', path: 'fan', fanAngle: 150, lineW: 2, spacing: 110, size: 6 });
b('Lines', 'Big sector', { ...F, shape: 'none', path: 'fan', fanAngle: 110, lineW: 0, spacing: 400, size: 6 });
b('Lines', 'Pac', { ...F, shape: 'none', path: 'fan', fanAngle: 300, lineW: 0, spacing: 400, size: 6 });
b('Lines', 'Triangle arcs', { shape: 'none', path: 'fan', fanEdge: 'tri', fanAngle: 50, lineW: 1.4, spacing: 70, size: 6 });
b('Lines', 'Nested triangles', { shape: 'none', path: 'fan', fanEdge: 'straight', fanAngle: 60, lineW: 1.2, spacing: 90, size: 6 });
b('Lines', 'Sector + arcs', { ...F, fillA: 0.35, shape: 'none', path: 'fan', fanAngle: 70, lineW: 1.2, spacing: 70, size: 6 });
b('Lines', 'Scaffold', { shape: 'none', path: 'streak', streakDir: 'random', angleStep: 45, streakMode: 'lines', streakLen: 9, streakCross: 0.6, streakWJit: 0.8, lineW: 3.5, opacity: 0.75, spacing: 70, size: 6 });
b('Lines', 'Barcode', { shape: 'none', path: 'streak', streakDir: 'fixed', angle: 0, streakMode: 'lines', streakLen: 10, streakCross: 0, streakWJit: 0.9, lineW: 6, scatter: 1.2, spacing: 70, size: 6 });
b('Lines', 'Fixed streaks', { shape: 'none', path: 'streak', streakDir: 'fixed', angle: 0, streakMode: 'lines', streakLen: 18, streakCross: 0, streakWJit: 0.5, lineW: 1.5, scatter: 2, spacing: 40, size: 6 });
b('Lines', 'Radar', { shape: 'none', path: 'radar', lineW: 1.6, radarRays: 0.35, rayW: 3, spacing: 45, size: 5 });
b('Lines', 'Radar rings', { shape: 'none', path: 'radar', lineW: 1.4, radarRays: 0.25, rayW: 2.5, radarSnap: 5, spacing: 45, size: 5 });
b('Lines', 'Spider web', { shape: 'none', path: 'radar', lineW: 0.7, radarRays: 0.6, rayW: 1, radarSnap: 3, spacing: 30, size: 4 });
b('Lines', 'Sector fan', { shape: 'wedge', sp: 0.12, fill: false, outline: 1.2, stripes: 3, stripeGap: 3, path: 'radar', lineW: 1.2, radarRays: 0.5, rayW: 1, radarSnap: 4, follow: true, angle: 90, spacing: 160, size: 10 });
b('Lines', 'Arcs', { ...F, shape: 'arc', sp: 0.5, follow: true, spacing: 80 });

// Webs
b('Webs', 'Web', { shape: 'none', path: 'web', lineW: 0.8, reach: 12, density: 0.35, opacity: 0.8, spacing: 30 });
b('Webs', 'Web dots', { ...F, size: 1.2, path: 'web', lineW: 0.6, reach: 10, density: 0.25, spacing: 200 });
b('Webs', 'Fur', { shape: 'none', path: 'fur', lineW: 0.7, reach: 8, density: 0.5, spacing: 15 });
b('Webs', 'Sketchy', { shape: 'none', path: 'web', lineW: 0.7, reach: 6, density: 0.6, opacity: 0.6, spacing: 20 });
b('Webs', 'Constellation', { ...F, shape: 'sparkle', sp: 0.5, path: 'web', lineW: 0.5, reach: 20, density: 0.15, sizeJit: 0.8, spacing: 200, size: 3 });
b('Webs', 'Net', { shape: 'circle', outline: 1, path: 'web', lineW: 0.7, reach: 15, density: 0.3, spacing: 120 });
b('Webs', 'Rings web', { shape: 'circle', outline: 1.5, count: 3, nest: 0.6, path: 'web', lineW: 0.5, reach: 14, density: 0.2, spacing: 180 });

// Organic
b('Organic', 'Leaves', { shape: 'leaf', sp: 0.5, fill: true, outline: 1, shade: 0.5, follow: true, angleJit: 0.3, scatter: 0.5, spacing: 70 });
b('Organic', 'Petals', { shape: 'flower', sides: 5, sp: 0.5, fill: true, outline: 1, shade: 0.6, randAngle: true, sizeJit: 0.5, scatter: 0.6 });
b('Organic', 'Daisies', { ...F, shape: 'flower', sides: 8, sp: 0.7, count: 2, nest: 0.35, randAngle: true, spacing: 140 });
b('Organic', 'Hearts', { ...F, shape: 'heart', sizeJit: 0.5, scatter: 0.6, angleJit: 0.2, spacing: 140 });
b('Organic', 'Moons', { ...F, shape: 'moon', sp: 0.5, randAngle: true, spacing: 120 });
b('Organic', 'Drops', { ...F, shape: 'drop', sp: 0.3, follow: true, sizeJit: 0.5, spacing: 120 });
b('Organic', 'Blobs', { ...F, shape: 'blob', sp: 0.6, sizeJit: 0.5, scatter: 0.6, randAngle: true });
b('Organic', 'Spirals', { ...F, shape: 'spiral', sp: 0.4, randAngle: true, sizeJit: 0.5, spacing: 150 });
b('Organic', 'Scales', { shape: 'dome', fill: true, outline: 1.5, shade: 0.5, follow: true, angle: 90, spacing: 40 });
b('Organic', 'Vines', { shape: 'leaf', sp: 0.4, fill: true, outline: 0, follow: true, path: 'chain', lineW: 1.5, angleJit: 0.5, size: 3, spacing: 120 });

// Mosaic (grid snapping; with Photo colour these turn a photo into a mosaic)
b('Mosaic', 'Tiles', { ...F, shape: 'square', grid: true, gridSize: 3, size: 3.4 });
b('Mosaic', 'Grout', { ...F, shape: 'square', grid: true, gridSize: 3, size: 3.6, sp: 0.2 });
b('Mosaic', 'Halftone', { ...F, grid: true, gridSize: 2.5, size: 2.5 });
b('Mosaic', 'Hex mosaic', { ...F, shape: 'poly', sides: 6, grid: true, gridType: 'hex', gridSize: 3, size: 3.55, angle: 30 });
b('Mosaic', 'Triangle mosaic', { ...F, shape: 'poly', sides: 3, grid: true, gridType: 'tri', gridSize: 3.4, size: 4.05, angle: -90 });
b('Mosaic', 'Mandala', { ...F, shape: 'flower', sides: 6, sp: 0.5, grid: true, gridType: 'polar', gridSize: 3, gridSpokes: 16, size: 3.2 });
b('Mosaic', 'Petal rings', { shape: 'leaf', sp: 0.45, fill: true, outline: 1, shade: 0.5, grid: true, gridType: 'polar', gridSize: 3.5, gridSpokes: 24, size: 3.4 });
b('Mosaic', 'Stained glass', { shape: 'square', fill: true, outline: 2.5, shade: 0.15, grid: true, gridSize: 5, size: 7 });
b('Mosaic', 'Studs', { shape: 'rounded', sp: 0.2, fill: true, outline: 1, shade: 0.7, count: 2, nest: 0.6, grid: true, gridSize: 4, size: 5.6 });
b('Mosaic', 'Diamond grid', { ...F, shape: 'diamond', sp: 0.5, grid: true, gridSize: 3, size: 3.2 });
b('Mosaic', 'Cross stitch', { shape: 'asterisk', sides: 2, sp: 0.25, angle: 45, grid: true, gridSize: 2, size: 2.6 });
b('Mosaic', 'Pointillism', { ...F, size: 1.2, sizeJit: 0.3, scatter: 3, spacing: 15 });
b('Mosaic', 'Pixel blocks', { ...F, shape: 'square', grid: true, gridSize: 4, size: 3.5, gridBig: 0.3 });
b('Mosaic', 'Block rings', { shape: 'square', outline: 11, count: 3, nest: 0.55, opacity: 0.55, grid: true, gridSize: 6, size: 6, gridBig: 0.4 });
b('Mosaic', 'Pixel rings', { shape: 'circle', outline: 2, grid: true, gridSize: 3, size: 3 });

// Neon (additive: best on a dark paper)
b('Neon', 'Glow cubes', { ...F, shape: 'cube', sp: 0.15, glow: 0.55, glowSize: 1.6, spacing: 260, size: 22, sizeJit: 0.3 });
b('Neon', 'Glow hex', { shape: 'poly', sides: 6, angle: 30, outline: 2.5, count: 2, nest: 0.72, glow: 0.5, glowSize: 1.4, spacing: 220, size: 18 });
b('Neon', 'Glow lines', { shape: 'none', path: 'chain', lineW: 2, glow: 0.6, glowSize: 1.2, spacing: 25 });
b('Neon', 'Glow web', { shape: 'none', path: 'web', lineW: 0.9, reach: 12, density: 0.3, glow: 0.45, glowSize: 0.9, spacing: 30 });
b('Neon', 'Neon rings', { outline: 3, count: 2, nest: 0.8, blend: 'add', opacity: 0.7 });
b('Neon', 'Glow dots', { ...F, blend: 'add', opacity: 0.25, sizeJit: 0.6, scatter: 0.6, spacing: 60 });
b('Neon', 'Neon web', { shape: 'none', path: 'web', lineW: 0.6, reach: 12, density: 0.35, blend: 'add', opacity: 0.6, spacing: 30 });
b('Neon', 'Neon stars', { shape: 'star', sides: 5, sp: 0.5, outline: 2, blend: 'add', randAngle: true });
b('Neon', 'Lasers', { shape: 'none', path: 'rays', lineW: 0.8, blend: 'add', opacity: 0.5, spacing: 30 });
b('Neon', 'Light trail', { shape: 'none', path: 'chain', lineW: 6, blend: 'add', opacity: 0.2, spacing: 15 });
b('Neon', 'Plasma', { ...F, size: 10, sizeJit: 0.5, blend: 'add', opacity: 0.08, spacing: 10 });
b('Neon', 'Neon polyline', { shape: 'circle', outline: 2, size: 2.5, path: 'poly', lineW: 2, blend: 'add' });
b('Neon', 'Neon squares', { shape: 'square', outline: 2, randAngle: true, sizeJit: 0.6, blend: 'add' });
b('Neon', 'Aurora', { ...F, shape: 'dash', sp: 0.5, follow: true, angle: 90, size: 12, blend: 'add', opacity: 0.12, spacing: 8 });
const CF = { fill: true, fillA: 1, outline: 0, path: 'circuit', sp: 0.12, aspect: 1 };
b('Circuit', 'Schematic', { ...CF, shape: 'schematic', size: 7, spacing: 150, lineW: 2.9, circuitBranch: 0.25 });
b('Circuit', 'Resistor chain', { ...CF, shape: 'resistor', size: 6, spacing: 130, lineW: 2.5 });
b('Circuit', 'RC ladder', { ...CF, shape: 'resistor', shape2: 'capacitor', size: 6, spacing: 140, lineW: 2.5, circuitBranch: 0.4 });
b('Circuit', 'Logic board', { ...CF, shape: 'chip', sides: 4, size: 9, spacing: 140, lineW: 3.8, circuitBranch: 0.5 });
b('Circuit', 'PCB traces', { ...CF, shape: 'schematic', size: 7, spacing: 160, lineW: 2.9, circuitStyle: 'pcb', circuitBranch: 0.45 });
b('Circuit', 'PCB chips', { ...CF, shape: 'chip', sides: 5, size: 10, spacing: 150, lineW: 4.2, circuitStyle: 'pcb', circuitBranch: 0.6 });
b('Circuit', 'Blinkenlights', { ...CF, shape: 'led', size: 6, spacing: 140, lineW: 2.5, glow: 0.5, glowSize: 1.5, circuitBranch: 0.2 });
b('Circuit', 'Grid circuit', { ...CF, shape: 'schematic', size: 6, spacing: 100, lineW: 2.5, grid: true, gridType: 'square', gridSize: 6, onePerCell: true, circuitBranch: 0.35 });
b('Circuit', 'Bare wires', { ...CF, shape: 'none', spacing: 120, size: 6, lineW: 2.5, circuitStyle: 'pcb', circuitBranch: 0.5 });
b('Circuit', 'Logic gates', { ...CF, shape: 'gates', sp: 0.1, size: 7, spacing: 150, lineW: 2.6, circuitBranch: 0.4 });
b('Circuit', 'Digital board', { ...CF, shape: 'gates', shape2: 'chip', seqMode: 'random', sides: 4, sp: 0.1, size: 8, spacing: 150, lineW: 3, circuitStyle: 'pcb', circuitBranch: 0.5 });
b('Circuit', 'Radio shack', { ...CF, shape: 'antenna', shape2: 'schematic', shape3: 'speaker', seqMode: 'random', sp: 0.1, size: 7, spacing: 140, lineW: 2.6, circuitBranch: 0.3 });
const SY = { fill: true, fillA: 1, outline: 0, sp: 0.3, aspect: 1 };
b('Diagrams', 'Flowchart', { ...SY, shape: 'flowmix', path: 'flow', sp: 0.25, aspect: 1.35, size: 7, spacing: 300, lineW: 2.6, circuitBranch: 0.15 });
b('Diagrams', 'Decision tree', { ...SY, shape: 'decision', shape2: 'process', path: 'flow', sp: 0.25, aspect: 1.3, size: 7, spacing: 300, lineW: 2.6, circuitBranch: 0.3 });
b('Diagrams', 'Subway map', { shape: 'circle', fill: false, outline: 3, path: 'metro', size: 2.6, spacing: 420, lineW: 9, circuitBranch: 0.45 });
b('Diagrams', 'Thin metro', { shape: 'circle', fill: false, outline: 2, path: 'metro', size: 1.6, spacing: 380, lineW: 4.5, circuitBranch: 0.35 });
b('Diagrams', 'Molecule', { shape: 'none', path: 'molecule', size: 3.4, spacing: 55, lineW: 2.2, circuitBranch: 0.35, sp: 0.35 });
b('Diagrams', 'Benzene chain', { shape: 'none', path: 'molecule', size: 3.4, spacing: 55, lineW: 2.2, circuitBranch: 0.85, sp: 0.35 });
b('Diagrams', 'Constellation', { ...SY, shape: 'sparkle', path: 'stars', size: 2.6, sizeJit: 0.6, spacing: 450, scatter: 3, lineW: 1, circuitBranch: 0.25, glow: 0.35, glowSize: 2 });
b('Diagrams', 'Star chart', { ...SY, shape: 'circle', path: 'stars', size: 1.1, sizeJit: 0.8, spacing: 500, scatter: 4, lineW: 0.8, circuitBranch: 0.4 });
b('Diagrams', 'Music staff', { ...SY, shape: 'notes', path: 'staff', sp: 0.3, size: 7, spacing: 130, lineW: 1.4 });
b('Symbols', 'Floating notes', { ...SY, shape: 'notes', sp: 0.35, size: 6, sizeJit: 0.3, spacing: 180, scatter: 2, angleJit: 0.08 });
b('Symbols', 'Alchemy', { ...SY, shape: 'alchemy', size: 6, spacing: 170 });
b('Symbols', 'Zodiac', { ...SY, shape: 'zodiac', size: 6, spacing: 170 });
b('Symbols', 'Planets & signs', { ...SY, shape: 'astro', size: 5, sizeJit: 0.3, spacing: 170, scatter: 1 });
b('Symbols', 'Map signs', { ...SY, shape: 'mapsigns', size: 6, sizeJit: 0.3, spacing: 140, scatter: 1 });
b('Symbols', 'Forest', { ...SY, shape: 'pine', shape2: 'tree', seqMode: 'random', size: 5, sizeJit: 0.4, spacing: 70, scatter: 1.5 });
b('Symbols', 'Compass roses', { ...SY, shape: 'compass', sp: 0.2, size: 9, spacing: 200 });
b('Symbols', 'Seed of life', { ...SY, shape: 'seed', sp: 0.12, size: 12, spacing: 120 });
b('Symbols', 'Flower of life', { ...SY, shape: 'flowerlife', sp: 0.05, size: 14, spacing: 140 });
b('Symbols', "Metatron's cube", { ...SY, shape: 'metatron', sp: 0.04, size: 14, spacing: 160 });
b('Symbols', 'Vesica chain', { ...SY, shape: 'vesica', sp: 0.15, size: 8, spacing: 50, follow: true });
b('Symbols', 'Three rings', { ...SY, shape: 'rings3', sp: 0.2, size: 8, spacing: 120, randAngle: true });
const RF = { fill: true, fillA: 1, outline: 0 };
b('Recursion', 'Droste spiral', { ...RF, shape: 'square', size: 7, spacing: 150, recDepth: 14, recScale: 0.84, recTurn: 18 });
b('Recursion', 'Shrinking echoes', { shape: 'circle', fill: false, outline: 2, size: 6, spacing: 120, recDepth: 8, recScale: 0.75, recTurn: 0 });
b('Recursion', 'Snowflake', { ...RF, shape: 'circle', size: 5, spacing: 250, recKids: 6, recKidDepth: 3, recKidScale: 0.38, recKidDist: 1.05 });
b('Recursion', 'Sierpinski', { shape: 'poly', sides: 3, angle: -90, fill: false, outline: 1.4, size: 16, spacing: 400, recKids: 3, recKidDepth: 4, recKidScale: 0.5, recKidDist: 0.333 });
b('Recursion', 'Triangle bloom', { ...RF, shape: 'poly', sides: 3, size: 7, spacing: 300, recKids: 3, recKidDepth: 4, recKidScale: 0.5, recKidDist: 1.0 });
b('Recursion', 'Square fractal', { shape: 'square', fill: false, outline: 1.6, size: 7, spacing: 300, recKids: 4, recKidDepth: 3, recKidScale: 0.45, recKidDist: 1.05, recKidTwist: 45 });
b('Recursion', 'Deco burst fractal', { ...RF, shape: 'sunburst', sides: 12, size: 7, spacing: 320, recKids: 5, recKidDepth: 2, recKidScale: 0.42, recKidDist: 1.1, recKidTwist: 18, metal: 0.5 });
b('Recursion', 'Fractal tree', { shape: 'none', path: 'tree', size: 6, spacing: 400, lineW: 3, treeDepth: 8, treeAngle: 24, treeRatio: 0.74, treeJit: 0.2 });
b('Recursion', 'Blossom tree', { ...RF, shape: 'flower', sides: 5, path: 'tree', size: 6, spacing: 400, lineW: 2.6, treeDepth: 7, treeAngle: 28, treeRatio: 0.72, treeJit: 0.25, glow: 0.2, glowSize: 1.2 });
b('Recursion', 'Fern fronds', { shape: 'none', path: 'tree', follow: true, angle: 90, size: 5, spacing: 160, lineW: 2, treeDepth: 6, treeAngle: 40, treeRatio: 0.62, treeJit: 0.05 });
b('Recursion', 'Twisted tower', { shape: 'poly', sides: 6, fill: false, outline: 1.5, size: 10, spacing: 400, recDepth: 16, recScale: 0.88, recTurn: 9, count: 2, nest: 0.7, twist: 30 });
const D3 = { fill: true, fillA: 1, outline: 0, depthShade: 0.45 };
b('3D', 'Columns', { ...D3, shape: 'circle', size: 4, spacing: 160, depthSlices: 40, depthHeight: 0.22 });
b('3D', 'Skyline', { ...D3, shape: 'square', size: 4, spacing: 110, depthSlices: 40, depthHeight: 0.35, depthJit: 0.8, grid: true, gridSize: 4.5, onePerCell: true });
b('3D', 'Pyramids', { ...D3, shape: 'square', size: 6, spacing: 220, depthSlices: 28, depthHeight: 0.18, depthShrink: 0.04 });
b('3D', 'Cones', { ...D3, shape: 'circle', size: 5, spacing: 200, depthSlices: 28, depthHeight: 0.2, depthShrink: 0 });
b('3D', 'Twisted towers', { ...D3, shape: 'poly', sides: 6, size: 5, spacing: 220, depthSlices: 30, depthHeight: 0.3, depthTwist: 120, depthShrink: 0.6 });
b('3D', 'Coil', { shape: 'circle', fill: false, outline: 2, size: 6, spacing: 300, depthSlices: 14, depthHeight: 0.3, depthShade: 0.3 });
b('3D', 'Rising tube', { fill: true, fillA: 1, outline: 0, shape: 'circle', size: 2.4, spacing: 12, depthMode: 'rise', depthHeight: 0.6 });
b('3D', 'Wave ribbon', { shape: 'circle', fill: true, size: 2, spacing: 20, depthMode: 'wave', depthHeight: 0.18, depthWaves: 3 });
b('3D', 'Star field', { ...D3, shape: 'sparkle', size: 1.6, sizeJit: 0.7, spacing: 60, scatter: 4, depthMode: 'scatter', depthHeight: 0.8, glow: 0.4, glowSize: 2 });
b('3D', 'Standing cards', { ...D3, shape: 'square', size: 5, spacing: 160, upright: true, depthShade: 0 });
b('3D', 'Standing trees', { ...D3, shape: 'pine', sp: 0.3, size: 7, spacing: 180, upright: true, depthShade: 0 });
b('3D', 'Deco skyscrapers', { ...D3, shape: 'ziggurat', size: 5, spacing: 200, upright: true, depthShade: 0, metal: 0.5 });
b('3D', 'Stacked rings', { shape: 'poly', sides: 6, fill: false, outline: 1.6, size: 7, spacing: 400, depthSlices: 10, depthHeight: 0.35, depthTwist: 60, depthShrink: 0.5, depthShade: 0.2 });

export const BRUSHES = B;

// Five-colour palettes for the swatches (Deco Sketch's swatch presets)
export const PALETTES = [
  ['Candy', ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#f4f1de']],
  ['Sunset', ['#2b1055', '#7c2b8c', '#d53a9d', '#ff9a3c', '#ffe066']],
  ['Ocean', ['#03045e', '#0077b6', '#00b4d8', '#90e0ef', '#caf0f8']],
  ['Forest', ['#1b4332', '#2d6a4f', '#52b788', '#b7e4c7', '#d8f3dc']],
  ['Neon', ['#ff00e5', '#00f0ff', '#39ff14', '#fff01f', '#ff3131']],
  ['Ember', ['#370617', '#9d0208', '#dc2f02', '#f48c06', '#ffba08']],
  ['Pastel', ['#ffadad', '#ffd6a5', '#fdffb6', '#caffbf', '#a0c4ff']],
  ['Mono', ['#111111', '#444444', '#888888', '#cccccc', '#ffffff']],
  ['Sepia', ['#3e2723', '#6d4c41', '#a1887f', '#d7ccc8', '#efebe9']],
  ['Retro', ['#264653', '#2a9d8f', '#e9c46a', '#f4a261', '#e76f51']],
  ['Berry', ['#4a0e4e', '#81267e', '#c32b81', '#f0447b', '#ffb3c6']],
  ['Ice', ['#e0fbfc', '#c2dfe3', '#9db4c0', '#5c6b73', '#253237']],
  ['Gold', ['#3d2c00', '#7a5a00', '#c9a227', '#f2d16b', '#fff4c2']],
  ['Primary', ['#d62828', '#f77f00', '#fcbf49', '#003049', '#eae2b7']],
  ['Desert', ['#6b4226', '#c97b45', '#e9b872', '#f4e1c1', '#a3b18a']],
  ['Galaxy', ['#0b0c2a', '#3c1a5b', '#7b2cbf', '#c77dff', '#e0aaff']],
  ['Deco gold', ['#e3c46a', '#b08d3c', '#f5ecd0', '#1f3b2c', '#0d0d0d']],
  ['Deco jade', ['#2fa58a', '#d9c28a', '#f2ead3', '#0f5d4e', '#101010']],
  ['Miami Deco', ['#f7a8c4', '#7fd6d0', '#b8ecc6', '#fbe3b0', '#3e7cb1']],
  ['Retro future', ['#1f3347', '#5f8796', '#e6ece4', '#f2a23a', '#e8742c']],
  ['Chrome & navy', ['#d7dde3', '#9aa6b2', '#ffffff', '#28467a', '#0b1d3a']]
];
export const BRUSH_BY_ID = Object.fromEntries(B.map((x) => [x.id, x]));
export const DEFAULT_BRUSH = 'circles-concentric';
