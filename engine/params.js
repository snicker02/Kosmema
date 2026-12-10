// Kosmema — the settings, described for snicker-kit (palettes on desktop, tabs on phones).
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)
import { SHAPES } from './util.js';
import { BRUSH_DEFAULTS as D, CATEGORIES, PALETTES } from './brushes.js';

export const RANDOM_SECTIONS = ['shape', 'size', 'dyn', 'color', 'sym'];

export function sections(app) {
  return [
    {
      id: 'brushes', title: 'Brushes', icon: 'brush', cols: 3,
      build(grid, kit) { app.buildPicker(grid, kit); }
    },
    {
      id: 'shape', title: 'Shape', icon: 'shape', params: [
        { id: 'shape', label: 'Shape', value: D.shape, dropdown: true, wide: true, options: SHAPES.map((s) => ({ value: s[0], label: s[1] })) },
        { id: 'sides', label: 'Sides / points', value: D.sides, min: 2, max: 16, int: true, keys: 'polygon star petals teeth spokes' },
        { id: 'sp', label: 'Shape detail', value: D.sp, min: 0, max: 1, step: 0.01, keys: 'roundness depth sharpness wobble turns' },
        { id: 'aspect', label: 'Stretch', value: D.aspect, min: 0.2, max: 5, log: true, step: 0.01, keys: 'aspect' },
        { id: 'count', label: 'Copies', value: D.count, min: 1, max: 8, int: true, keys: 'nested concentric count' },
        { id: 'nest', label: 'Copy scale', value: D.nest, min: 0.3, max: 1, step: 0.01, keys: 'nested' },
        { id: 'twist', label: 'Copy twist', value: D.twist, min: -180, max: 180, step: 0.5, unit: '°' },
        { id: 'stackY', label: 'Copy lift', value: D.stackY, min: -1.5, max: 1.5, step: 0.01, keys: 'tiered stack setback tower' },
        { type: 'group', label: 'Path' },
        { id: 'path', label: 'Path', value: D.path, wide: true, dropdown: true, options: [
          { value: 'stamp', label: 'Stamps' }, { value: 'chain', label: 'Chain (connect stamps)' },
          { value: 'rays', label: 'Rays from start' }, { value: 'echo', label: 'Echo (rays from last stroke end)' },
          { value: 'web', label: 'Web (connect nearby)' },
          { value: 'fur', label: 'Fur' }, { value: 'poly', label: 'Polyline (tap points)' },
          { value: 'frieze', label: 'Frieze (straight band)' }, { value: 'speed', label: 'Speed lines' },
          { value: 'frame', label: 'Deco frame (drag a box)' }] },
        { id: 'spacing', label: 'Spacing', value: D.spacing, min: 5, max: 500, log: true, step: 1, unit: '%' },
        { id: 'lineW', label: 'Line width', value: D.lineW, min: 0, max: 30, step: 0.1, keys: 'connect chain web' },
        { id: 'reach', label: 'Web reach', value: D.reach, min: 1, max: 50, step: 0.1, unit: '%' },
        { id: 'density', label: 'Web density', value: D.density, min: 0, max: 1, step: 0.01 }
      ]
    },
    {
      id: 'size', title: 'Size & angle', icon: 'detail', params: [
        { id: 'size', label: 'Size', value: D.size, min: 0.3, max: 40, log: true, step: 0.01, unit: '%', keys: 'brush diameter' },
        { id: 'sizeJit', label: 'Size jitter', value: D.sizeJit, min: 0, max: 1, step: 0.01 },
        { id: 'outline', label: 'Outline width', value: D.outline, min: 0, max: 30, step: 0.1, keys: 'stroke width' },
        { id: 'shade', label: 'Outline shade', value: D.shade, min: 0, max: 1.6, step: 0.01, keys: 'outline colour darker' },
        { id: 'stripes', label: 'Pinstripes', value: D.stripes, min: 1, max: 4, int: true, keys: 'deco parallel outlines inlay' },
        { id: 'stripeGap', label: 'Pinstripe gap', value: D.stripeGap, min: 0.3, max: 6, step: 0.01 },
        { id: 'metal', label: 'Metal sheen', value: D.metal, min: 0, max: 1, step: 0.01, keys: 'gold brass chrome deco' },
        { id: 'fill', label: 'Fill shapes', value: D.fill },
        { id: 'fillA', label: 'Fill opacity', value: D.fillA, min: 0, max: 1, step: 0.01 },
        { id: 'opacity', label: 'Opacity', value: D.opacity, min: 0.01, max: 1, step: 0.01 },
        { id: 'blend', label: 'Blend', value: D.blend, options: [{ value: 'normal', label: 'Normal' }, { value: 'add', label: 'Glow' }, { value: 'screen', label: 'Screen' }] },
        { type: 'group', label: 'Angle' },
        { id: 'angle', label: 'Angle', value: D.angle, min: -180, max: 180, step: 0.5, wrap: true, unit: '°' },
        { id: 'angleJit', label: 'Angle jitter', value: D.angleJit, min: 0, max: 1, step: 0.01 },
        { id: 'randAngle', label: 'Random angle', value: D.randAngle },
        { id: 'follow', label: 'Follow stroke', value: D.follow, keys: 'direction rotate' },
        { type: 'group', label: 'Placement' },
        { id: 'scatter', label: 'Scatter', value: D.scatter, min: 0, max: 5, step: 0.01 },
        { id: 'grid', label: 'Snap to grid', value: D.grid, keys: 'mosaic' },
        { id: 'gridSize', label: 'Grid size', value: D.gridSize, min: 0.5, max: 20, log: true, step: 0.01, unit: '%' },
        { id: 'onePerCell', label: 'One per cell', value: D.onePerCell }
      ]
    },
    {
      id: 'dyn', title: 'Dynamics', icon: 'sparkle', params: [
        { id: 'spdSize', label: 'Speed → size', value: D.spdSize, min: -1, max: 1, step: 0.01, keys: 'draw speed velocity' },
        { id: 'spdWidth', label: 'Speed → width', value: D.spdWidth, min: -1, max: 1, step: 0.01, keys: 'draw speed velocity' },
        { id: 'spdAlpha', label: 'Speed → opacity', value: D.spdAlpha, min: -1, max: 1, step: 0.01, keys: 'draw speed velocity' },
        { id: 'pressure', label: 'Pen pressure → size', value: true, keys: 'stylus pencil' },
        { id: 'smooth', label: 'Smoothing', value: 0.35, min: 0, max: 0.95, step: 0.01, keys: 'stabilizer lazy' }
      ]
    },
    {
      id: 'color', title: 'Color', icon: 'color', params: [
        { id: 'cmode', label: 'Color from', value: 'swatch', wide: true, options: [
          { value: 'solid', label: 'Solid' }, { value: 'swatch', label: 'Swatches' }, { value: 'next', label: 'Next swatch' },
          { value: 'cycle', label: 'Hue cycle' },
          { value: 'gradient', label: 'Gradient' }, { value: 'photo', label: 'Photo' }] },
        { id: 'color', label: 'Draw color', value: '#ffd166' },
        { id: 'pick', label: 'Eyedropper', run() { app.setTool('pick'); } },
        { type: 'group', label: 'Swatches' },
        { id: 'palette', label: 'Palette', value: 'custom', wide: true, dropdown: true, norand: true, keys: 'swatch preset colours',
          options: [{ value: 'custom', label: 'Custom' }].concat(PALETTES.map((x) => ({ value: x[0], label: x[0] }))) },
        { id: 's1', label: 'Swatch 1', value: '#ef476f' },
        { id: 's2', label: 'Swatch 2', value: '#ffd166' },
        { id: 's3', label: 'Swatch 3', value: '#06d6a0' },
        { id: 's4', label: 'Swatch 4', value: '#118ab2' },
        { id: 's5', label: 'Swatch 5', value: '#f4f1de' },
        { id: 'swRand', label: 'New swatches', run() { app.randomSwatches(); } },
        { type: 'group', label: 'Cycle / gradient / photo' },
        { id: 'cycle', label: 'Cycle speed', value: 1, min: 0, max: 8, step: 0.01, keys: 'hue rainbow' },
        { id: 'grad', label: 'Gradient', type: 'gradient', value: { name: 'Sunset', stops: [[0, '#2b1055'], [0.35, '#d53a9d'], [0.7, '#ff9a3c'], [1, '#ffe066']] } },
        { id: 'gradLen', label: 'Gradient length', value: 60, min: 2, max: 400, log: true, step: 0.1, unit: '%' },
        { id: 'sample', label: 'Photo sample', value: 'area', options: [{ value: 'area', label: 'Area' }, { value: 'center', label: 'Center' }] },
        { id: 'hueJit', label: 'Hue jitter', value: 0, min: 0, max: 1, step: 0.01 },
        { id: 'litJit', label: 'Light jitter', value: 0, min: 0, max: 1, step: 0.01, keys: 'brightness' }
      ]
    },
    {
      id: 'sym', title: 'Symmetry', icon: 'warp', params: [
        { id: 'sym', label: 'Symmetry', value: 'none', wide: true, dropdown: true, options: [
          { value: 'none', label: 'None' }, { value: 'mirrorX', label: 'Mirror left / right' }, { value: 'mirrorY', label: 'Mirror top / bottom' },
          { value: 'quad', label: 'Four-way mirror' }, { value: 'radial', label: 'Radial' }, { value: 'kaleido', label: 'Kaleidoscope' }] },
        { id: 'symN', label: 'Radial copies', value: 6, min: 2, max: 24, int: true },
        { id: 'symCx', label: 'Center X', value: 0.5, min: 0, max: 1, step: 0.001 },
        { id: 'symCy', label: 'Center Y', value: 0.5, min: 0, max: 1, step: 0.001 },
        { id: 'symGuide', label: 'Show guides', value: true, norand: true },
        { id: 'symCenter', label: 'Center it', run(kit) { kit.set('symCx', 0.5); kit.set('symCy', 0.5); kit.commit(); } }
      ]
    },
    {
      id: 'canvas', title: 'Canvas', icon: 'layers', params: [
        { id: 'bg', label: 'Paper', value: '#15151a', keys: 'background' },
        { id: 'photoA', label: 'Photo while drawing', value: 0.6, min: 0, max: 1, step: 0.01, keys: 'trace opacity' },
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
        { id: 'recMbps', label: 'Quality', value: 12, min: 2, max: 40, step: 1, unit: ' Mbps' },
        { id: 'recReplay', label: 'Record replay', run() { app.replay(true); } },
        { id: 'recLive', label: 'Record live / stop', run() { app.recordLive(); } }
      ]
    }
  ];
}

export const NO_RANDOM = ['canvas', 'replay', 'brushes'];
export { CATEGORIES };
