// Kosmema — the settings, described for snicker-kit (palettes on desktop, tabs on phones).
// Every section that can be randomized is split into named groups; each group heading gets a dice button
// (main.js), and the palette header's dice randomizes all of the section's groups.
// rnd: [min, max] is the range the dice use (the slider keeps its full range); rndSkip lists choices the dice avoid.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)
import { SHAPES, WALLPAPER } from './util.js';
import { BRUSH_DEFAULTS as D, CATEGORIES, PALETTES } from './brushes.js';

export const RANDOM_SECTIONS = ['shape', 'size', 'dyn', 'color', 'sym'];   // the top-bar Random; the grid is left alone
export const DICE_SECTIONS = ['shape', 'size', 'grid', 'dyn', 'color', 'sym', 'auto'];

export function sections(app) {
  return [
    {
      id: 'brushes', title: 'Brushes', icon: 'brush', cols: 3,
      build(grid, kit) { app.buildPicker(grid, kit); }
    },
    {
      id: 'shape', title: 'Shape', icon: 'shape', params: [
        { type: 'group', label: 'Shape' },
        { id: 'shape', label: 'Shape', value: D.shape, dropdown: true, wide: true, options: SHAPES.map((s) => ({ value: s[0], label: s[1] })) },
        { id: 'shape2', label: 'Then shape 2', value: D.shape2, dropdown: true, rndSkip: ['none'], options: [{ value: 'off', label: 'Off' }].concat(SHAPES.map((s) => ({ value: s[0], label: s[0] === 'none' ? 'Gap' : s[1] }))), keys: 'sequence alternate beads' },
        { id: 'shape3', label: 'Then shape 3', value: D.shape3, dropdown: true, options: [{ value: 'off', label: 'Off' }].concat(SHAPES.map((s) => ({ value: s[0], label: s[0] === 'none' ? 'Gap' : s[1] }))), keys: 'sequence alternate beads' },
        { id: 'seqMode', label: 'Sequence', value: D.seqMode, options: [{ value: 'order', label: 'In order' }, { value: 'random', label: 'Random' }] },
        { id: 'sides', label: 'Sides / points', value: D.sides, min: 2, max: 16, int: true, rnd: [3, 12], keys: 'polygon star petals teeth spokes' },
        { id: 'sp', label: 'Shape detail', value: D.sp, min: 0, max: 1, step: 0.01, keys: 'roundness depth sharpness wobble turns' },
        { id: 'aspect', label: 'Stretch', value: D.aspect, min: 0.2, max: 5, log: true, step: 0.01, rnd: [0.45, 2.2], keys: 'aspect' },
        { type: 'group', label: 'Copies' },
        { id: 'count', label: 'Copies', value: D.count, min: 1, max: 8, int: true, rnd: [1, 5], keys: 'nested concentric count' },
        { id: 'nest', label: 'Copy scale', value: D.nest, min: 0.3, max: 1, step: 0.01, rnd: [0.5, 0.92], keys: 'nested' },
        { id: 'twist', label: 'Copy twist', value: D.twist, min: -180, max: 180, step: 0.5, rnd: [-45, 45], unit: '°' },
        { id: 'stackY', label: 'Copy lift', value: D.stackY, min: -1.5, max: 1.5, step: 0.01, rnd: [0, 1], rndZero: 0.6, keys: 'tiered stack setback tower' },
        { type: 'group', label: 'Recursion' },
        { id: 'recDepth', label: 'Shrinking copies', value: D.recDepth, min: 0, max: 24, int: true, rnd: [0, 12], rndZero: 0.5, keys: 'recursion droste spiral zoom tunnel fractal' },
        { id: 'recScale', label: 'Shrink', value: D.recScale, min: 0.3, max: 0.97, step: 0.005, rnd: [0.6, 0.92] },
        { id: 'recTurn', label: 'Turn each', value: D.recTurn, min: -180, max: 180, step: 0.5, unit: '°', rnd: [-40, 40] },
        { id: 'recKids', label: 'Fractal children', value: D.recKids, min: 0, max: 8, int: true, rnd: [0, 6], rndZero: 0.5, keys: 'recursion fractal snowflake sierpinski children' },
        { id: 'recKidDepth', label: 'Levels', value: D.recKidDepth, min: 1, max: 5, int: true, rnd: [1, 3] },
        { id: 'recKidScale', label: 'Child size', value: D.recKidScale, min: 0.15, max: 0.8, step: 0.01, rnd: [0.3, 0.55] },
        { id: 'recKidDist', label: 'Child distance', value: D.recKidDist, min: 0.3, max: 2.5, step: 0.01, rnd: [0.8, 1.4] },
        { id: 'recKidTwist', label: 'Child twist', value: D.recKidTwist, min: -180, max: 180, step: 0.5, unit: '°', rnd: [-45, 45] },
        { type: 'group', label: 'Depth (3D)' },
        { id: 'depthMode', label: 'Height', value: D.depthMode, options: [{ value: 'flat', label: 'Flat on the layer' }, { value: 'rise', label: 'Rises along the stroke' },
          { value: 'wave', label: 'Waves up and down' }, { value: 'scatter', label: 'Scattered in depth' }], keys: '3d depth height rise wave' },
        { id: 'depthHeight', label: 'Height', value: D.depthHeight, min: 0, max: 1, step: 0.005, rnd: [0.05, 0.4], keys: '3d depth extrude' },
        { id: 'depthSlices', label: 'Extrude slices', value: D.depthSlices, min: 1, max: 60, int: true, rnd: [1, 24], rndZero: 0.6, keys: '3d extrude column tower solid' },
        { id: 'depthShrink', label: 'Top size', value: D.depthShrink, min: 0, max: 2, step: 0.01, rnd: [0.2, 1.2], keys: 'cone pyramid taper' },
        { id: 'depthTwist', label: 'Extrude twist', value: D.depthTwist, min: -360, max: 360, step: 1, unit: '°', rnd: [-120, 120] },
        { id: 'depthShade', label: 'Side shading', value: D.depthShade, min: 0, max: 1, step: 0.01, rnd: [0, 0.6] },
        { id: 'depthWaves', label: 'Waves', value: D.depthWaves, min: 0.5, max: 12, step: 0.5, rnd: [1, 6] },
        { id: 'depthJit', label: 'Height variety', value: D.depthJit, min: 0, max: 1, step: 0.01, rnd: [0, 0.8] },
        { id: 'upright', label: 'Stand up off the layer', value: D.upright, wide: true, keys: '3d upright standing billboard card' },
        { type: 'group', label: 'Path' },
        { id: 'path', label: 'Path', value: D.path, wide: true, dropdown: true, rndSkip: ['poly', 'frame'], options: [
          { value: 'stamp', label: 'Stamps' }, { value: 'chain', label: 'Chain (connect stamps)' },
          { value: 'rays', label: 'Rays from start' }, { value: 'echo', label: 'Echo (rays from last stroke end)' },
          { value: 'web', label: 'Web (connect nearby)' }, { value: 'radar', label: 'Radar (rays + arcs round the start)' },
          { value: 'streak', label: 'Long lines / ladders' },
          { value: 'fan', label: 'Radial arcs (fan from the start)' },
          { value: 'fur', label: 'Fur' }, { value: 'poly', label: 'Polyline (tap points)' },
          { value: 'frieze', label: 'Frieze (straight band)' }, { value: 'speed', label: 'Speed lines' },
          { value: 'frame', label: 'Deco frame (drag a box)' }, { value: 'circuit', label: 'Circuit (wire the parts together)' },
          { value: 'flow', label: 'Flowchart (arrows box to box)' }, { value: 'metro', label: 'Subway map (45° lines + stations)' },
          { value: 'stars', label: 'Constellation (stars joined by lines)' }, { value: 'staff', label: 'Music staff (notes on five lines)' },
          { value: 'molecule', label: 'Molecule (bonds, rings, atoms)' }, { value: 'tree', label: 'Fractal tree (branches from each stamp)' }] },
        { id: 'treeDepth', label: 'Branch levels', value: D.treeDepth, min: 1, max: 10, int: true, rnd: [4, 8] },
        { id: 'treeAngle', label: 'Branch angle', value: D.treeAngle, min: 0, max: 90, step: 0.5, unit: '°', rnd: [12, 45] },
        { id: 'treeRatio', label: 'Branch shrink', value: D.treeRatio, min: 0.4, max: 0.9, step: 0.01, rnd: [0.6, 0.8] },
        { id: 'treeJit', label: 'Branch wobble', value: D.treeJit, min: 0, max: 1, step: 0.01, rnd: [0, 0.4] },
        { id: 'spacing', label: 'Spacing', value: D.spacing, min: 5, max: 500, log: true, step: 1, rnd: [40, 240], unit: '%' },
        { id: 'lineW', label: 'Line width', value: D.lineW, min: 0, max: 30, step: 0.1, rnd: [0.6, 4], keys: 'connect chain web' },
        { id: 'reach', label: 'Web reach', value: D.reach, min: 1, max: 50, step: 0.1, rnd: [4, 20], unit: '%' },
        { id: 'density', label: 'Web density', value: D.density, min: 0, max: 1, step: 0.01, rnd: [0.1, 0.5] },
        { id: 'streakMode', label: 'Long lines as', value: D.streakMode, options: [{ value: 'lines', label: 'Lines' }, { value: 'ladder', label: 'Ladder boxes' }, { value: 'rise', label: 'Rising needles' }], keys: 'streak blueprint ladder boxes skyline needles bars' },
        { id: 'streakDir', label: 'Long lines go', value: D.streakDir, options: [{ value: 'follow', label: 'Along the stroke' }, { value: 'fixed', label: 'At the Angle' }, { value: 'random', label: 'Random angles' }], keys: 'scaffold barcode crossing direction' },
        { id: 'streakWJit', label: 'Width variety', value: D.streakWJit, min: 0, max: 1, step: 0.01, rnd: [0, 0.9], keys: 'thick thin barcode' },
        { id: 'streakLen', label: 'Line length ×', value: D.streakLen, min: 1, max: 60, step: 0.1, rnd: [3, 20], keys: 'streak long' },
        { id: 'streakCross', label: 'Crosswise', value: D.streakCross, min: 0, max: 1, step: 0.01, rnd: [0, 0.6], keys: 'perpendicular cross' },
        { id: 'fanAngle', label: 'Fan angle', value: D.fanAngle, min: 10, max: 340, step: 1, unit: '°', rnd: [40, 200], keys: 'radial arcs sector pac wifi wedge' },
        { id: 'fanEdge', label: 'Fan edge', value: D.fanEdge, options: [{ value: 'arc', label: 'Arcs' }, { value: 'straight', label: 'Straight' }, { value: 'tri', label: 'Arcs in a triangle' }], keys: 'radial arcs triangle straight base' },
        { id: 'radarRays', label: 'Radar rays', value: D.radarRays, min: 0, max: 1, step: 0.01, rnd: [0.1, 0.7], keys: 'spokes radial' },
        { id: 'rayW', label: 'Ray width ×', value: D.rayW, min: 0.2, max: 10, step: 0.01, rnd: [0.6, 5] },
        { id: 'circuitStyle', label: 'Wires', value: D.circuitStyle, options: [{ value: 'wire', label: 'Schematic (right angles)' }, { value: 'pcb', label: 'PCB traces (45°)' }], keys: 'circuit board schematic pcb trace electronics' },
        { id: 'circuitBranch', label: 'Branches / rings', value: D.circuitBranch, min: 0, max: 1, step: 0.01, rnd: [0, 0.6], keys: 'circuit board junction connect' },
        { id: 'radarSnap', label: 'Ring spacing', value: D.radarSnap, min: 0, max: 20, step: 0.1, rnd: [0, 8], rndZero: 0.4, unit: '%', keys: 'radar rings concentric' }
      ]
    },
    {
      id: 'size', title: 'Size & angle', icon: 'detail', params: [
        { type: 'group', label: 'Size & style' },
        { id: 'size', label: 'Size', value: D.size, min: 0.3, max: 40, log: true, step: 0.01, rnd: [1.5, 14], unit: '%', keys: 'brush diameter' },
        { id: 'sizeJit', label: 'Size jitter', value: D.sizeJit, min: 0, max: 1, step: 0.01, rnd: [0, 0.8] },
        { id: 'outline', label: 'Outline width', value: D.outline, min: 0, max: 30, step: 0.1, rnd: [0, 5], keys: 'stroke width' },
        { id: 'shade', label: 'Outline shade', value: D.shade, min: 0, max: 1.6, step: 0.01, rnd: [0.3, 1.4], keys: 'outline colour darker' },
        { id: 'stripes', label: 'Pinstripes', value: D.stripes, min: 1, max: 4, int: true, rnd: [1, 3], keys: 'deco parallel outlines inlay' },
        { id: 'stripeGap', label: 'Pinstripe gap', value: D.stripeGap, min: 0.3, max: 6, step: 0.01, rnd: [1, 3] },
        { id: 'metal', label: 'Metal sheen', value: D.metal, min: 0, max: 1, step: 0.01, rnd: [0, 0.8], rndZero: 0.5, keys: 'gold brass chrome deco' },
        { id: 'fill', label: 'Fill shapes', value: D.fill, rand: true },
        { id: 'fillA', label: 'Fill opacity', value: D.fillA, min: 0, max: 1, step: 0.01, rnd: [0.2, 1] },
        { id: 'glow', label: 'Glow', value: D.glow, min: 0, max: 1, step: 0.01, rnd: [0, 0.7], rndZero: 0.7, keys: 'halo neon light bloom' },
        { id: 'glowSize', label: 'Glow size', value: D.glowSize, min: 0.2, max: 8, step: 0.01, rnd: [0.6, 3], unit: '%' },
        { id: 'drip', label: 'Drips', value: D.drip, min: 0, max: 1, step: 0.01, rnd: [0, 0.6], rndZero: 0.7, keys: 'paint run drip melt' },
        { id: 'dripLen', label: 'Drip length', value: D.dripLen, min: 0.3, max: 8, step: 0.01, rnd: [1, 4] },
        { id: 'opacity', label: 'Opacity', value: D.opacity, min: 0.01, max: 1, step: 0.01, rnd: [0.45, 1] },
        { id: 'blend', label: 'Blend', value: D.blend, dropdown: true, options: [{ value: 'normal', label: 'Normal' }, { value: 'add', label: 'Glow (add)' }, { value: 'screen', label: 'Screen' },
          { value: 'multiply', label: 'Multiply' }, { value: 'overlay', label: 'Overlay' }, { value: 'softlight', label: 'Soft light' }, { value: 'hardlight', label: 'Hard light' },
          { value: 'darken', label: 'Darken' }, { value: 'lighten', label: 'Lighten' }, { value: 'difference', label: 'Difference' }, { value: 'exclusion', label: 'Exclusion' },
          { value: 'dodge', label: 'Color dodge' }, { value: 'burn', label: 'Color burn' }, { value: 'subtract', label: 'Subtract' }, { value: 'divide', label: 'Divide' },
          { value: 'hue', label: 'Hue' }, { value: 'saturation', label: 'Saturation' }, { value: 'color', label: 'Color' }, { value: 'luminosity', label: 'Luminosity' }],
          keys: 'blend mode multiply overlay difference darken lighten dodge burn hue' },
        { type: 'group', label: 'Angle' },
        { id: 'angle', label: 'Angle', value: D.angle, min: -180, max: 180, step: 0.5, wrap: true, unit: '°' },
        { id: 'angleJit', label: 'Angle jitter', value: D.angleJit, min: 0, max: 1, step: 0.01, rnd: [0, 0.5] },
        { id: 'randAngle', label: 'Random angle', value: D.randAngle, rand: true },
        { id: 'angleStep', label: 'Angle step', value: D.angleStep, min: 0, max: 90, step: 1, unit: '°', rnd: [0, 60], rndZero: 0.7, keys: 'snap isometric 60 45 rotate' },
        { id: 'follow', label: 'Follow stroke', value: D.follow, rand: true, keys: 'direction rotate' },
        { type: 'group', label: 'Placement' },
        { id: 'scatter', label: 'Scatter', value: D.scatter, min: 0, max: 5, step: 0.01, rnd: [0, 1.5] }
      ]
    },
    {
      id: 'grid', title: 'Grid & guides', icon: 'tidy', params: [
        { type: 'group', label: 'Grid' },
        { id: 'grid', label: 'Snap to grid', value: D.grid, rand: true, keys: 'mosaic constrain to grid' },
        { id: 'gridType', label: 'Grid type', value: D.gridType, options: [
          { value: 'square', label: 'Square' }, { value: 'hex', label: 'Hex' }, { value: 'hexflat', label: 'Hex (flat top)' }, { value: 'tri', label: 'Triangle' }, { value: 'polar', label: 'Polar' }], keys: 'hexagon triangle polar mandala rings spokes' },
        { id: 'gridSize', label: 'Grid size', value: D.gridSize, min: 0.5, max: 20, log: true, step: 0.01, rnd: [2, 8], unit: '%', keys: 'cell ring spacing' },
        { id: 'gridSpokes', label: 'Polar spokes', value: D.gridSpokes, min: 3, max: 64, int: true, rnd: [6, 32] },
        { id: 'onePerCell', label: 'One per cell', value: D.onePerCell },
        { id: 'gridBig', label: 'Big blocks', value: D.gridBig, min: 0, max: 1, step: 0.01, rnd: [0, 0.5], rndZero: 0.5, keys: 'square grid 2x2 pixel blocks' },
        { id: 'gridShow', label: 'Show grid', value: true, norand: true, keys: 'visible overlay' },
        { type: 'group', label: 'Stroke guide' },
        { id: 'guide', label: 'Guide', value: 'free', norand: true, options: [
          { value: 'free', label: 'Free' }, { value: 'line', label: 'Straight' }, { value: 'circle', label: 'Circle / arc' }], keys: 'straight line ruler circle arc constrain shift' },
        { id: 'angleSnap', label: 'Angle snap', value: 15, norand: true, options: [{ value: 0, label: 'Off' }, { value: 15, label: '15°' }, { value: 30, label: '30°' }, { value: 45, label: '45°' }, { value: 90, label: '90°' }] },
        { id: 'arcSweep', label: 'Arc sweep', value: 360, min: 10, max: 360, step: 1, norand: true, unit: '°', keys: 'fan half circle' }
      ]
    },
    {
      id: 'dyn', title: 'Dynamics', icon: 'sparkle', params: [
        { type: 'group', label: 'Speed & pen' },
        { id: 'spdSize', label: 'Speed → size', value: D.spdSize, min: -1, max: 1, step: 0.01, keys: 'draw speed velocity' },
        { id: 'spdWidth', label: 'Speed → width', value: D.spdWidth, min: -1, max: 1, step: 0.01, keys: 'draw speed velocity' },
        { id: 'spdAlpha', label: 'Speed → opacity', value: D.spdAlpha, min: -1, max: 1, step: 0.01, keys: 'draw speed velocity' },
        { id: 'pressure', label: 'Pen pressure → size', value: true, keys: 'stylus pencil' },
        { id: 'smooth', label: 'Smoothing', value: 0.35, min: 0, max: 0.95, step: 0.01, norand: true, keys: 'stabilizer lazy' },
        { type: 'group', label: 'Animation' },
        { id: 'grow', label: 'Grow in', value: true, norand: true, keys: 'animate animation grow pop meditative' },
        { id: 'growMs', label: 'Grow time', value: 380, min: 80, max: 2000, step: 10, unit: ' ms', norand: true },
        { id: 'growStyle', label: 'Style', value: 'smooth', norand: true, options: [{ value: 'smooth', label: 'Smooth' }, { value: 'pop', label: 'Pop' }, { value: 'spin', label: 'Spin in' }] }
      ]
    },
    {
      id: 'color', title: 'Color', icon: 'color', params: [
        { type: 'group', label: 'Color mode' },
        { id: 'cmode', label: 'Color from', value: 'swatch', wide: true, options: [
          { value: 'solid', label: 'Solid' }, { value: 'swatch', label: 'Swatches' }, { value: 'next', label: 'Next swatch' },
          { value: 'cycle', label: 'Hue cycle' },
          { value: 'gradient', label: 'Gradient' }, { value: 'photo', label: 'Photo' }] },
        { id: 'color', label: 'Draw color', value: '#ffd166' },
        { id: 'pick', label: 'Eyedropper', run() { app.setTool('pick'); } },
        { type: 'group', label: 'Swatches' },
        { id: 'palette', label: 'Palette', value: 'custom', wide: true, dropdown: true, rndSkip: ['custom'], keys: 'swatch preset colours',
          options: [{ value: 'custom', label: 'Custom' }].concat(PALETTES.map((x) => ({ value: x[0], label: x[0] }))) },
        { id: 's1', label: 'Swatch 1', value: '#ef476f', norand: true },
        { id: 's2', label: 'Swatch 2', value: '#ffd166', norand: true },
        { id: 's3', label: 'Swatch 3', value: '#06d6a0', norand: true },
        { id: 's4', label: 'Swatch 4', value: '#118ab2', norand: true },
        { id: 's5', label: 'Swatch 5', value: '#f4f1de', norand: true },
        { id: 'swRand', label: 'New swatches', run() { app.randomSwatches(); } },
        { type: 'group', label: 'Lens' },
        { id: 'lens', label: 'Photo inside shapes', value: D.lens, wide: true, options: [
          { value: 'off', label: 'Off' }, { value: 'zoom', label: 'Zoom' }, { value: 'shift', label: 'Shift (prism)' }, { value: 'mirror', label: 'Mirror' },
          { value: 'rotate', label: 'Rotate' }, { value: 'invert', label: 'Invert' }, { value: 'kaleido', label: 'Kaleido' }, { value: 'swirl', label: 'Swirl' }], keys: 'lens fragment prism refract' },
        { id: 'lensAmt', label: 'Lens amount', value: D.lensAmt, min: 0, max: 1, step: 0.01, rnd: [0.15, 0.85] },
        { type: 'group', label: 'Cycle / gradient / photo' },
        { id: 'cycle', label: 'Cycle speed', value: 1, min: 0, max: 8, step: 0.01, rnd: [0.3, 4], keys: 'hue rainbow' },
        { id: 'grad', label: 'Gradient', type: 'gradient', value: { name: 'Sunset', stops: [[0, '#2b1055'], [0.35, '#d53a9d'], [0.7, '#ff9a3c'], [1, '#ffe066']] } },
        { id: 'gradLen', label: 'Gradient length', value: 60, min: 2, max: 400, log: true, step: 0.1, rnd: [10, 200], unit: '%' },
        { id: 'sample', label: 'Photo sample', value: 'area', options: [{ value: 'area', label: 'Area' }, { value: 'center', label: 'Center' }] },
        { id: 'hueJit', label: 'Hue jitter', value: 0, min: 0, max: 1, step: 0.01, rnd: [0, 0.3] },
        { id: 'litJit', label: 'Light jitter', value: 0, min: 0, max: 1, step: 0.01, rnd: [0, 0.3], keys: 'brightness' }
      ]
    },
    {
      id: 'sym', title: 'Symmetry', icon: 'warp', params: [
        { type: 'group', label: 'Symmetry' },
        { id: 'sym', label: 'Symmetry', value: 'none', wide: true, dropdown: true, options: [
          { value: 'none', label: 'None' }, { value: 'mirrorX', label: 'Mirror left / right' }, { value: 'mirrorY', label: 'Mirror top / bottom' },
          { value: 'quad', label: 'Four-way mirror' }, { value: 'radial', label: 'Radial' }, { value: 'kaleido', label: 'Kaleidoscope' },
          { value: 'wallpaper', label: 'Wallpaper pattern (17 groups)' }] },
        { id: 'wpGroup', label: 'Pattern group', value: 'p4m', wide: true, dropdown: true, options: WALLPAPER.map((w) => ({ value: w[0], label: w[1] })), keys: 'wallpaper group tile pattern p4m p6m' },
        { id: 'wpCell', label: 'Cell size', value: 0.25, min: 0.06, max: 0.8, step: 0.005, rnd: [0.12, 0.4], keys: 'wallpaper tile repeat' },
        { id: 'wpAspect', label: 'Cell aspect', value: 1, min: 0.4, max: 2.5, step: 0.01, rnd: [0.6, 1.6], keys: 'wallpaper rectangle' },
        { id: 'wpFit', label: 'Fit cells to canvas (seamless tile)', value: false, wide: true, norand: true, keys: 'seamless tile repeat wallpaper' },
        { id: 'symN', label: 'Radial copies', value: 6, min: 2, max: 24, int: true, rnd: [3, 12] },
        { id: 'symCx', label: 'Center X', value: 0.5, min: 0, max: 1, step: 0.001, norand: true },
        { id: 'symCy', label: 'Center Y', value: 0.5, min: 0, max: 1, step: 0.001, norand: true },
        { id: 'symGuide', label: 'Show guides', value: true, norand: true },
        { id: 'symCenter', label: 'Center it', run(kit) { kit.set('symCx', 0.5); kit.set('symCy', 0.5); kit.commit(); } }
      ]
    },
    {
      id: 'auto', title: 'Auto', icon: 'curve', params: [
        { type: 'group', label: 'Follow the photo' },
        { id: 'autoFollow', label: 'Follow', value: 'edges', options: [{ value: 'edges', label: 'Edges' }, { value: 'flow', label: 'Flow (everywhere)' }], keys: 'contours trace' },
        { id: 'autoBrush', label: 'Brushes', value: 'current', wide: true, rndSkip: ['picked'], options: [
          { value: 'current', label: 'Current brush' }, { value: 'picked', label: 'Random: my ✓ brushes' },
          { value: 'category', label: 'Random: this category' }, { value: 'any', label: 'Random: any brush' }] },
        { id: 'autoChoose', label: 'Choose brushes…', keys: 'mark use skip exclude include', run() { app.chooseAutoBrushes(); } },
        { id: 'autoColor', label: 'Color', value: 'photo', options: [{ value: 'photo', label: 'From the photo' }, { value: 'brush', label: 'Brush colors' }] },
        { id: 'autoBase', label: 'Base layer', value: 'none', dropdown: true, options: [
          { value: 'none', label: 'None' }, { value: 'mosaic-tiles', label: 'Mosaic tiles' }, { value: 'mosaic-halftone', label: 'Halftone' },
          { value: 'mosaic-hex-mosaic', label: 'Hex mosaic' }, { value: 'mosaic-stained-glass', label: 'Stained glass' }, { value: 'mosaic-pointillism', label: 'Pointillism' }] },
        { type: 'group', label: 'Lines' },
        { id: 'autoLines', label: 'Max lines', value: 160, min: 10, max: 800, int: true, rnd: [60, 300] },
        { id: 'autoGap', label: 'Line gap', value: 2.5, min: 0.5, max: 12, step: 0.1, rnd: [1.2, 5], unit: '%' },
        { id: 'autoMin', label: 'Min length', value: 4, min: 1, max: 40, step: 0.5, rnd: [2, 10], unit: '%' },
        { id: 'autoMax', label: 'Max length', value: 45, min: 5, max: 150, step: 1, rnd: [15, 80], unit: '%' },
        { id: 'autoEdge', label: 'Edge threshold', value: 0.3, min: 0, max: 1, step: 0.01, rnd: [0.15, 0.55] },
        { id: 'autoSmooth', label: 'Smoothness', value: 0.45, min: 0, max: 1, step: 0.01, rnd: [0.2, 0.8] },
        { id: 'autoSize', label: 'Brush size ×', value: 0.6, min: 0.1, max: 3, step: 0.01, rnd: [0.3, 1.3] },
        { id: 'autoReplace', label: 'Replace previous pass', value: true, norand: true },
        { id: 'autoGo', label: 'Generate', run() { app.autoGenerate(); } },
        { type: 'group', label: 'Spirograph' },
        { id: 'spType', label: 'Curve', value: 'hypo', wide: true, options: [{ value: 'hypo', label: 'Inside the ring' }, { value: 'epi', label: 'Outside the ring' }, { value: 'rose', label: 'Rose' }], keys: 'spirograph hypotrochoid epitrochoid rose curve gear' },
        { id: 'spRing', label: 'Ring teeth', value: 96, min: 12, max: 150, int: true, rnd: [48, 150], keys: 'spirograph gear' },
        { id: 'spWheel', label: 'Wheel teeth', value: 52, min: 3, max: 140, int: true, rnd: [12, 90], keys: 'spirograph gear' },
        { id: 'spPen', label: 'Pen hole', value: 0.8, min: 0, max: 2, step: 0.01, rnd: [0.3, 1.2], keys: 'spirograph offset' },
        { id: 'spPetals', label: 'Petals', value: 5, min: 1, max: 12, int: true, rnd: [2, 9], keys: 'rose rhodonea' },
        { id: 'spPetalDiv', label: 'Petal divisor', value: 1, min: 1, max: 9, int: true, rnd: [1, 5], keys: 'rose rhodonea' },
        { id: 'spSize', label: 'Size', value: 40, min: 2, max: 70, step: 0.5, rnd: [20, 48], unit: '%' },
        { id: 'spTurn', label: 'Turn', value: 0, min: -180, max: 180, step: 0.5, wrap: true, unit: '°', rnd: [-180, 180] },
        { id: 'spLaps', label: 'Draw portion', value: 1, min: 0.02, max: 1, step: 0.01, rnd: [0.4, 1], keys: 'partial laps' },
        { id: 'spGo', label: 'Draw spirograph', keys: 'spirograph add stroke', run() { app.drawSpiro(); } }
      ]
    },
    {
      id: 'd3', title: '3D & layers', icon: 'camera', params: [
        { type: 'group', label: 'Layers' },
        { id: 'layer', label: 'Draw on layer', value: '1', options: ['1', '2', '3', '4', '5', '6', '7', '8'].map((v) => ({ value: v, label: 'Layer ' + v + (v === '1' ? ' (back)' : v === '8' ? ' (front)' : '') })), norand: true, keys: 'layer layers depth' },
        { id: 'lyShow', label: 'Show this layer', value: true, norand: true },
        { id: 'lyOpacity', label: 'Layer opacity', value: 1, min: 0, max: 1, step: 0.01, norand: true, keys: 'layer opacity transparency fade' },
        { id: 'lyBlend', label: 'Layer blend', value: 'normal', dropdown: true, norand: true, keys: 'layer blend mode', options: [{ value: 'normal', label: 'Normal' }, { value: 'add', label: 'Glow (add)' }, { value: 'screen', label: 'Screen' },
          { value: 'multiply', label: 'Multiply' }, { value: 'overlay', label: 'Overlay' }, { value: 'softlight', label: 'Soft light' }, { value: 'hardlight', label: 'Hard light' },
          { value: 'darken', label: 'Darken' }, { value: 'lighten', label: 'Lighten' }, { value: 'difference', label: 'Difference' }, { value: 'exclusion', label: 'Exclusion' },
          { value: 'dodge', label: 'Color dodge' }, { value: 'burn', label: 'Color burn' }, { value: 'subtract', label: 'Subtract' }, { value: 'divide', label: 'Divide' },
          { value: 'hue', label: 'Hue' }, { value: 'saturation', label: 'Saturation' }, { value: 'color', label: 'Color' }, { value: 'luminosity', label: 'Luminosity' }] },
        { id: 'lyBack', label: '◀ Move layer back', run() { app.layerOp('back'); } },
        { id: 'lyFwd', label: 'Move layer forward ▶', run() { app.layerOp('fwd'); } },
        { id: 'lyMerge', label: 'Merge down', run() { app.layerOp('merge'); } },
        { id: 'lyTake', label: 'Move last stroke here', run() { app.layerOp('take'); } },
        { id: 'lyClear', label: 'Clear this layer', run() { app.layerOp('clear'); } },
        { id: 'lyRepeat', label: 'Repeats behind', value: 0, min: 0, max: 30, int: true, rnd: [0, 12], keys: 'repeat copies stack 3d' },
        { id: 'lyDepth', label: 'Repeat spacing', value: 0.06, min: 0.005, max: 0.4, step: 0.005, rnd: [0.02, 0.15] },
        { id: 'lyScale', label: 'Repeat scale', value: 1, min: 0.7, max: 1.3, step: 0.005, rnd: [0.88, 1.08] },
        { id: 'lyTwist', label: 'Repeat twist', value: 0, min: -45, max: 45, step: 0.5, unit: '°', rnd: [-12, 12] },
        { id: 'lyFade', label: 'Repeat fade', value: 0.15, min: 0, max: 0.9, step: 0.01, rnd: [0, 0.4] },
        { type: 'group', label: '3D view' },
        { id: 'view3d', label: '3D view (draw on the layer, hand tool turns)', value: false, wide: true, norand: true, keys: '3d three dimensional perspective orbit depth' },
        { id: 'd3Face', label: 'Draw facing the view (each stroke on its own sheet)', value: true, wide: true, norand: true, keys: '3d draw plane facing camera sketch' },
        { id: 'd3Gap', label: 'Layer gap', value: 0.2, min: 0, max: 1, step: 0.01, rnd: [0.08, 0.4] },
        { id: 'd3Yaw', label: 'Turn (Y axis)', value: 28, min: -180, max: 180, step: 0.5, wrap: true, unit: '°', rnd: [-50, 50] },
        { id: 'd3Pitch', label: 'Tilt (X axis)', value: -14, min: -180, max: 180, step: 0.5, wrap: true, unit: '°', rnd: [-35, 35] },
        { id: 'd3Roll', label: 'Roll (Z axis)', value: 0, min: -180, max: 180, step: 0.5, wrap: true, unit: '°', rnd: [-20, 20] },
        { id: 'd3Fov', label: 'Perspective', value: 40, min: 10, max: 100, step: 1, unit: '°', rnd: [25, 70] },
        { id: 'd3Zoom', label: '3D zoom', value: 1, min: 0.3, max: 3, step: 0.01, norand: true },
        { id: 'd3Fog', label: 'Depth fade', value: 0.35, min: 0, max: 1, step: 0.01, rnd: [0, 0.6], keys: 'fog haze' },
        { id: 'd3Sway', label: 'Sway', value: 0, min: 0, max: 45, step: 0.5, unit: '°', rnd: [0, 20], keys: 'rock wobble orbit animate' },
        { id: 'd3SwaySpeed', label: 'Sway speed', value: 0.15, min: 0.02, max: 1, step: 0.01, unit: ' Hz' },
        { id: 'd3Reset', label: 'Reset 3D view', run() { app.reset3d(); } },
        { type: 'group', label: 'Snap view' },
        { id: 'svFront', label: 'Front', run() { app.snapView('front'); } },
        { id: 'svBack', label: 'Back', run() { app.snapView('back'); } },
        { id: 'svLeft', label: 'Left side', run() { app.snapView('left'); } },
        { id: 'svRight', label: 'Right side', run() { app.snapView('right'); } },
        { id: 'svTop', label: 'Top', run() { app.snapView('top'); } },
        { id: 'svBottom', label: 'Bottom', run() { app.snapView('bottom'); } },
        { id: 'svTurnL', label: 'Turn −90°', run() { app.snapView('turn-'); } },
        { id: 'svTurnR', label: 'Turn +90°', run() { app.snapView('turn+'); } },
        { id: 'svTiltU', label: 'Tilt −90°', run() { app.snapView('tilt-'); } },
        { id: 'svTiltD', label: 'Tilt +90°', run() { app.snapView('tilt+'); } },
        { id: 'svRollL', label: 'Roll −90°', run() { app.snapView('roll-'); } },
        { id: 'svRollR', label: 'Roll +90°', run() { app.snapView('roll+'); } },
        { id: 'd2Depth', label: '2D depth look (3D brushes, repeats)', value: 0.6, min: 0, max: 1.5, step: 0.01, norand: true, keys: '3d extrude oblique flat view' },
        { id: 'd2Angle', label: '2D depth angle', value: 60, min: 0, max: 360, step: 1, unit: '°', norand: true }
      ]
    },
    {
      id: 'canvas', title: 'Canvas', icon: 'layers', params: [
        { id: 'bg', label: 'Paper', value: '#15151a', keys: 'background' },
        { id: 'bgMode', label: 'Paper style', value: 'solid', options: [{ value: 'solid', label: 'Solid' }, { value: 'vertical', label: 'Gradient ↓' }, { value: 'radial', label: 'Radial' }], keys: 'background gradient' },
        { id: 'bg2', label: 'Paper 2', value: '#000000', keys: 'background gradient second colour' },
        { id: 'photoA', label: 'Photo while drawing', value: 0.6, min: 0, max: 1, step: 0.01, keys: 'trace opacity' },
        { id: 'grain', label: 'Grain', value: 0, min: 0, max: 1, step: 0.01, keys: 'noise film texture' },
        { id: 'mottle', label: 'Paper texture', value: 0, min: 0, max: 1, step: 0.01, keys: 'grunge aged worn mottled scratches' },
        { id: 'photoExp', label: 'Photo in export', value: 0, min: 0, max: 1, step: 0.01, keys: 'background opacity' },
        { id: 'canvasShape', label: 'Shape', value: 'square', dropdown: true, options: [
          { value: 'square', label: 'Square' }, { value: 'portrait', label: 'Portrait 3:4' }, { value: 'landscape', label: 'Landscape 4:3' },
          { value: 'wide', label: 'Wide 16:9' }, { value: 'tall', label: 'Tall 9:16' }, { value: 'photo', label: 'Photo' }] },
        { id: 'canvasRes', label: 'Resolution', value: 2048, options: [1024, 1536, 2048, 3072, 4096].map((v) => ({ value: v, label: v + ' px' })) },
        { id: 'keepOnPhoto', label: 'Keep drawing on new photo', value: true },
        { id: 'openPhoto', label: 'Open photo', run() { app.openFile('image'); } },
        { id: 'noPhoto', label: 'Remove photo', run() { app.removePhoto(); } },
        { id: 'clear', label: 'Clear drawing (keep photo)', run() { app.clearDrawing(); } },
        { id: 'saveDrawing', label: 'Save drawing', run() { app.saveDrawing(); } },
        { id: 'openDrawing', label: 'Open drawing', run() { app.openFile('drawing'); } }
      ]
    },
    {
      id: 'replay', title: 'Replay', icon: 'anim', params: [
        { id: 'replayDur', label: 'Replay length', value: 8, min: 2, max: 60, step: 0.5, unit: ' s' },
        { id: 'play', label: 'Play replay', run() { app.replay(false); } },
        { type: 'group', label: 'Video' },
        { id: 'recFmt', label: 'Format', value: 'mp4', options: [{ value: 'mp4', label: 'MP4' }, { value: 'webm', label: 'WebM' }] },
        { id: 'recSize', label: 'Size', value: 1080, options: [720, 1080, 1440, 2160].map((v) => ({ value: v, label: v + 'p' })) },
        { id: 'recFps', label: 'FPS', value: 30, options: [24, 30, 60] },
        { id: 'recQ', label: 'Quality', value: 'auto', options: [{ value: 'auto', label: 'Auto (by size and FPS)' }, { value: 'high', label: 'High' }, { value: 'max', label: 'Maximum' }, { value: 'custom', label: 'Custom bitrate' }] },
        { id: 'recMbps', label: 'Bitrate', value: 40, min: 2, max: 100, step: 1, unit: ' Mbps' },
        { id: 'recReplay', label: 'Record replay', run() { app.replay(true); } },
        { id: 'recLive', label: 'Record live / stop', run() { app.recordLive(); } },
        { type: 'group', label: 'Living animation' },
        { id: 'living', label: 'Living animation', value: false, wide: true, norand: true, keys: 'animate animation spin pulse twinkle shimmer alive moving' },
        { id: 'liveSpin', label: 'Spin', value: 30, min: -180, max: 180, step: 1, unit: '°/s', rnd: [-90, 90] },
        { id: 'livePulse', label: 'Pulse', value: 0.15, min: 0, max: 0.6, step: 0.01, rnd: [0, 0.35] },
        { id: 'liveTwinkle', label: 'Twinkle', value: 0, min: 0, max: 1, step: 0.01, rnd: [0, 0.7] },
        { id: 'liveHue', label: 'Hue shimmer', value: 0, min: 0, max: 180, step: 1, unit: '°', rnd: [0, 90] },
        { id: 'liveSpeed', label: 'Speed', value: 0.4, min: 0.05, max: 2, step: 0.01, unit: ' Hz', rnd: [0.15, 1] },
        { id: 'liveVary', label: 'Out of step', value: 0.5, min: 0, max: 1, step: 0.01, rnd: [0, 1], keys: 'ripple random phase' },
        { id: 'liveLoop', label: 'Loop length', value: 6, min: 2, max: 30, step: 0.5, unit: ' s', norand: true },
        { id: 'recLoop', label: 'Record one loop', run() { app.recordLoop(); } }
      ]
    }
  ];
}

// group label -> param ids, per section (from the schema above)
export function groupsOf(defs) {
  const out = {};
  for (const sd of defs) {
    if (!sd.params) continue;
    const gs = [];
    let cur = null;
    for (const p of sd.params) {
      if (p.type === 'group') { cur = { label: p.label, ids: [] }; gs.push(cur); continue; }
      if (!cur) { cur = { label: '', ids: [] }; gs.push(cur); }
      if (p.id && !p.run) cur.ids.push(p.id);
    }
    out[sd.id] = gs;
  }
  return out;
}

export { CATEGORIES };
