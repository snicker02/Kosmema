# Kosmema

**Live:** https://snicker02.github.io/Kosmema/

Kosmema (Greek *κόσμημα*, "ornament") is a decorative sketching app for the browser. Every stroke lays down shapes: stamps, chains, rays, webs and mosaics. It's a spiritual successor to Deco Sketch, the iOS and Android app by Ben Guerrette, which is no longer available.

## Simple, My setup and Full

Three buttons in the top bar decide how much of the app you see. Your drawing stays the same whichever you pick.

- **Simple** (the default, never changes): Photo, Brushes, Colors, Size, Symmetry, Clear and Reset view on the picture; Save, undo/redo, theme, Shelf, fullscreen and help in the top bar.
- **My setup**: starts as a copy of Simple. **Add or remove** lets you tick any other setting or tool in the app.
- **Full**: everything.

**Photo** opens a picture to draw over, and your strokes take its colors until you pick others under Colors. Press Photo again to hide it, swap it or remove it. Save keeps the photo as you see it: hide it first to save only your drawing. **Brushes** has 27 of the brushes, to pick by their picture. **Colors** offers a rainbow, 15 color sets, single colors, or any color you like. **Symmetry** has 12 ready-made kinds. They all apply to the next strokes, and a new brush keeps the colors and symmetry you picked. **Clear** starts over, and Undo brings the drawing back.

## Features

- **177 brushes in 13 categories** (plus **My brushes**): Art Deco, Retro, Lens, Circles, Blocks, Triangles, Polygons, Stars, Lines, Webs, Organic, Mosaic and Neon. Each one has a live preview. Picking a brush is only a starting point, and every setting stays editable.
- **34 shapes**, including 10 Art Deco motifs (sunburst, fan / shell, ziggurat, stepped arch, chevron stack, fountain, lightning bolt, fluted column, lattice grille, keystone), plus a wedge (pie slice) and isometric cubes (line drawing, or solid with shaded faces), each drawn as an anti-aliased signed distance field: circle, square, rounded square, polygon, star, sparkle, diamond, cross, heart, dome, arc, moon, leaf, flower, gear, spiral, dash, chevron, asterisk, drop and blob. Each shape can be outlined, filled or both, with nested copies that scale, twist and stack into tiers (Copy lift builds setback towers). Pinstripes give up to 4 parallel outlines, and Metal sheen shades shapes like gold or chrome inlay.
- **Paths**: Radial arcs (Deco Sketch's fan type: arcs round the stroke's start spanning Fan angle, with their edges; with Fill, solid sectors, and 300° makes pac-man shapes), Long lines / ladders (along the stroke, at one fixed angle, or at random snapped angles, with Width variety for scaffolds and barcodes) (each stamp shoots long straight lines, ladder boxes divided into square cells, or rising needles straight up the canvas), Radar (rays fanning out from where the stroke starts, with arcs swept around that centre as you drag; Ring spacing snaps the arcs to rings), Art Deco frieze (a straight band of evenly repeated ornaments, locked to your first drag direction), Deco frame (drag a box to get nested stepped frames with corner and centre ornaments), Streamline speed lines (parallel strands), stamps, chains, rays from the start point, echo rays (every point of a stroke draws a line back to where the previous stroke ended, like Deco Sketch's Dot Lines Echo; New line starts fresh), webs that connect nearby stamps, fur, and polylines built by tapping points, with Close shape and New line.
- **Dynamics**: draw speed can change the size, outline width and opacity, and pen pressure can change the size. There is also smoothing, size and angle jitter, random angle, follow-the-stroke, scatter, and grid snapping for mosaics.
- **Color** can be solid, come from 5 swatches (20 palette presets, including Deco gold, Deco jade, Miami Deco and Chrome & navy, or set each one), step to the next swatch with every stroke and every polyline side (Deco Sketch's Color Cycle), cycle through hues, follow an Iris gradient along the stroke, or be sampled from a photo, at a single point or averaged under the shape. Sampling a photo turns it into a mosaic. You can also add hue and lightness jitter and pick colors with an eyedropper.
- **Symmetry**: mirror left/right or top/bottom, four-way, radial, or kaleidoscope, with on-screen guides.
- **Photo**: open, drop, paste or take a photo from the Shelf, then draw over it. You set how strongly the photo shows while you draw and in the export separately.
- **Grow-in animation** (Dynamics → Animation, on by default): new shapes grow into place as you draw, Smooth, Pop or Spin in, as in Deco Sketch's original animated strokes. Replays and recorded videos show it too; exports are unaffected.
- **Glow**: any brush can get a soft light halo around its shapes and lines (Size & angle → Glow, Glow size). Rays with the Wedge shape become light beams fanning from the stroke's start (Light fan). Both are as in the glowing hex lines of Deco Sketch's photo pieces.
- **Drips**: shapes can drip paint straight down the canvas, with a bead at the end (Size & angle → Drips, Drip length).
- **Gradient paper**: Canvas → Paper style (Solid, Gradient ↓, Radial) with Paper 2.
- **Paper texture**: Canvas → Grain and Paper texture add film grain and a soft, worn paper look, in the view and in exports.
- **Grid & guides**: Snap to grid with **square, hex, triangle or polar** grids (polar = rings × spokes around the symmetry centre, shapes turned to face outward; triangle cells alternate up / down), shown on screen while snapping (never exported). **Stroke guides**: Free, **Straight** (or hold Shift) and **Circle / arc** (drag from the centre; Arc sweep sets how much of the circle), with angle snap. Top-bar buttons and the G / L keys toggle them.
- **Shape sequences**: Then shape 2 / Then shape 3 alternate shapes along a stroke, in order or at random; "Gap" leaves a space (beads, dot-dash, jewel chains).
- **Lens stamps**: the fill of each shape shows the photo, transformed inside it: zoom, prism shift, mirror, rotate, invert, kaleido or swirl (Color → Lens, and the Lens brush category).
- **My brushes**: ＋ Save brush stores the current look (shape, path, dynamics and colors) as your own brush with a thumbnail; Update, Rename, Delete, and Export / Import as a .json file to share or back up.
- **Dice everywhere**: every palette header has a dice button that randomizes the whole section, and every subsection heading has one for just that group (on phones they sit at the top of each tab). The dice use sensible ranges and skip settings like smoothing and the symmetry centre, so a roll stays drawable. The dice on Brushes picks a random brush.
- **Auto**: with a photo loaded, Generate traces evenly spaced lines along the photo's edges (or its overall flow) and draws them with the current brush or random brushes (from the current category, from all brushes, or only from the brushes you marked ✓; brushes marked ✕ are never used — mark them with Choose brushes… / "Mark for Auto" in the brush picker), colored from the photo or with the brush colors. An optional base layer (mosaic tiles, halftone, hex mosaic, stained glass, pointillism) lays a mosaic of the photo first. Each pass is one undo step, and Generate again swaps in a new variation (Undo brings the previous one back). Passes replay and record like hand-drawn strokes.
- **Spirograph** (Auto → Spirograph): draws a hypotrochoid (wheel inside the ring), epitrochoid (wheel outside) or rose curve as one ordinary stroke, so the current brush, symmetry, recursion, layer and colors all apply, and it replays and records like a hand-drawn line. Set Ring teeth, Wheel teeth and Pen hole (or Petals and Petal divisor for a rose), Size, Turn and Draw portion; whole-number teeth mean every curve closes. A dashed preview shows while you change the settings; Draw spirograph adds it (one undo step). It's centred on the symmetry centre when symmetry or a polar grid is on, otherwise on the canvas centre.
- **Replay**: watch the drawing build up stroke by stroke, or record the replay or a live session as an MP4 or WebM video.
- **Export** in PNG, JPG or WebP at any size up to your GPU's limit. The strokes are drawn again at that size, so they stay sharp.
- **Save drawing** writes the strokes, settings and photo to a `.json` file. Open it again to keep drawing, replay it, or re-color it from a different photo.
- **Erase** with the current brush, and undo or redo any stroke or polyline point.

## Credits

Kosmema is inspired by **Deco Sketch** by **Ben Guerrette** ([benguerrette.info](https://benguerrette.info)). Its brushes, echo lines, color cycling and photo coloring are the starting point for this app. Kosmema is made with Ben's blessing. It is an independent project, not made by him, and all code here is new. Thanks also to Jerry Jobe, whose Deco Sketch tutorials on The App Whisperer documented how the app worked.

## Controls

| | Desktop | Phone / tablet |
|---|---|---|
| Draw | drag | one finger |
| Zoom | wheel | pinch |
| Pan | Space + drag, middle or right drag, Shift + wheel | two fingers |
| Tools | D draw · X erase · I eyedropper · H pan · 0 fit · G grid · L guide | top bar |
| Straight line | hold Shift, or Guide → Straight | Line guide button |
| Brush size | `[` `]` | Size & angle tab |
| Clear drawing (keeps the photo) | Clear button · Delete | Clear button |
| Polyline / echo | Enter closes · N starts a new line | Close shape / New line buttons |

Settings apply to new strokes. Each stroke keeps the settings it was drawn with.

## Structure

```
index.html          page + shared kit / shelf / analytics
main.js             app: input, history, polylines, files, export, replay, video, brush picker
css/style.css
engine/shaders.js   GLSL: SDF stamp shader, composite shader
engine/gl.js        WebGL1 renderer: art layer, stamp batches, composite, read-back
engine/stamps.js    deterministic stroke → stamps generator (paths, dynamics, symmetry, color)
engine/brushes.js   brush library
engine/params.js    settings schema for snicker-kit
engine/photo.js     photo decode, cover fit, CPU sampling pyramid
engine/recorder.js  WebM / MP4 recording (MediaRecorder, or WebCodecs + a small MP4 muxer)
engine/spiro.js     spirograph curves (hypotrochoid, epitrochoid, rose) as stroke points
engine/util.js      random numbers, color conversion, shape table
ui/                 the buttons, brush gallery and small pickers on the picture (Simple, My setup)
kit/                this app's own copy of snicker-kit, with the three setups
snicker-ui.js       shared themes + export file names
```

The app uses WebGL1 and has no dependencies. Desktop and phone layouts come from `snicker-kit` (its own copy in `kit/`).

## Changelog

- **3.12.0** — **Photo** button in Simple: open a picture and draw over it in its own colors. Hide the photo to see and save only your drawing.
- **3.11.0** — Three setups: **Simple** has the few buttons most people need, **My setup** shows only the settings you tick, and **Full** is the whole app. In Simple, **Brushes**, **Colors**, **Size**, **Symmetry** and **Clear** are right on the picture.
- **3.10.0**: layer controls and snap views. Each layer now has its own opacity and blend mode (Normal, Glow, Screen, Multiply, Overlay, Difference and the rest), applied to the whole layer including its repeats; in the 3D view opacity applies, blend shows as Normal. New layer buttons: Move layer back / forward (swaps it with its neighbour, settings and all), Merge down, Move last stroke here, Clear this layer; each is one Undo step. New Snap view group: Front, Back, Left side, Right side, Top, Bottom, and Turn / Tilt / Roll ±90°, eased along the shortest way round (turns the 3D view on if it is off).
- **3.9.0**: Spirograph (Auto → Spirograph): hypotrochoid, epitrochoid and rose curves drawn as a stroke with the current brush, with a dashed preview while you tune them. Ported from Wireframe Trail Studio.
- **3.8.0**: much better video. MP4 now uses the browser's H.264 encoder directly (WebCodecs), so the bitrate and frame rate you set are what you get. Record one loop and Record replay render off-screen frame by frame: every frame at exactly the set FPS, at any size (2160p60 included), however long each frame takes to draw, with a progress readout on the red badge; loops join seamlessly. New Quality setting: Auto (scales the bitrate with size × FPS), High, Maximum, or Custom bitrate (up to 100 Mbps). Record live stays real time. WebM still records in real time through MediaRecorder.
- **3.7.0**: full 3D rotation on all three axes. Turn (Y), Tilt (X) and the new Roll (Z) each go all the way round (−180° to 180°, wrapping), so you can look from behind, from above, upside down. Dragging with the hand tool, right button or Space keeps going past the old ±80° stop; Shift-drag or a two-finger twist rolls. Strokes drawn facing the view remember the roll too, so they always land square to the screen.
- **3.6.0**: layer Repeats behind now work for strokes drawn in the 3D view (each stacks copies behind itself, along the way it faces) and for 3D brushes (each copy keeps its height). They use the layer's Depth, Scale, Twist, Fade and the 3D Fog, like the flat layer repeats. In the 3D view the drawing tools show a crosshair pointer instead of no cursor at all. Repeats behind now also show in flat 2D: each copy is pushed back along the 2D depth look direction (opposite to where 3D-brush height rises), scaled, turned, faded and fogged; the setting is renamed "2D depth look (3D brushes, repeats)".
- **3.5.0**: true 3D sketching. With Draw facing the view on (the default), a stroke drawn in the 3D view goes on its own sheet facing the camera as it is at that moment, so it looks exactly as drawn; turn the view and it stays put in space, seen from the side. Turn, draw, turn, draw to build a drawing in depth. Those strokes are depth-sorted with the layer sheets and save with the drawing. Turn the option off to draw onto the layer's own sheet as before.
- **3.4.0**: 3D brushes. Shape > Depth (3D): Height (flat, rising along the stroke, waving, scattered in depth), Extrude slices (a stack of copies up to Height, with Top size, Extrude twist and Side shading — columns, pyramids, cones, twisted towers), Height variety, and Stand up off the layer. In the 3D view these strokes are drawn in perspective on their layer, sorted far to near; in 2D, height shows as an offset (3D & layers > 2D depth look and angle). New 3D brush category.
- **3.3.0**: draw in the 3D view. Strokes land on the layer chosen in Draw on layer, wherever it is turned to (a dashed frame shows that layer); an empty layer gets its own plane so you can start one in 3D. Turn the view with the hand tool, right-drag, middle-drag or Space-drag; on touch, two fingers turn and pinch zooms.
- **3.2.0**: Layers and a 3D view (new 3D & layers section). Draw on layer picks layer 1 (back) to 8 (front) for new strokes; layers stack in order, and each can be hidden. Each layer can have Repeats behind it: copies of itself set back by Repeat spacing, scaled, twisted and fading. 3D view shows every layer as a plane spaced by Layer gap, with its repeats behind it: drag to turn and tilt, wheel or pinch to zoom, Perspective, Depth fade, and Sway to rock it on its own. Exports, video and Living animation all work in 3D. Drawings save their layers.
- **3.1.1**: fix: Iris… and the random-gradient button in Color work again (the shared gradient library wasn't loaded, so they said Iris wasn't reachable).
- **3.1.0**: Recursion. Shape > Recursion: Shrinking copies repeats every stamp (and its symmetry copies) smaller and turned toward the symmetry centre, a Droste spiral; Fractal children grows copies round each shape's corners, then round those, for snowflakes, Sierpinski triangles and square fractals. New Fractal tree path: each stamp grows a branching tree (levels, angle, shrink, wobble), with the brush shape as blossoms on the tips. New Recursion brush category.
- **3.0.0**: Wallpaper symmetry: all 17 plane symmetry groups (p1 … p6m) with Cell size, Cell aspect (rectangular groups), the lattice shown as a guide and Fit cells to canvas for seamless tiles. Living animation (Replay section): every shape keeps spinning and pulsing round its own centre, colors shimmer and twinkle, in a ripple from the centre or each out of step; Record one loop saves a seamless MP4/WebM loop, and exports take the frame on screen.
- **2.9.0**: about 75 new symbol shapes, grouped in the Shape menus: more electronics (fuse, potentiometer, crystal, lamp, speaker, antenna, motor, transformer), logic gates (AND, OR, NOT, NAND, NOR, XOR), alchemy (four elements, mercury, sulfur, salt), planets and all twelve zodiac signs, music (notes, rests, clefs, sharp, flat), map signs (compass rose, mountains, trees, waves), sacred geometry (vesica piscis, seed of life, flower of life, Metatron's cube, three rings), flowchart boxes and atom letters; "mixed" shapes pick a random member each stamp. New paths: Flowchart (arrows box to box), Subway map (45° lines and stations), Constellation (stars joined by lines), Music staff (notes on five lines with a clef and bar lines) and Molecule (a bond chain with benzene rings and side groups). New Diagrams and Symbols brush categories and three more Circuit brushes.
- **2.8.0**: 16 more blend modes: Multiply, Overlay, Soft light, Hard light, Darken, Lighten, Difference, Exclusion, Color dodge, Color burn, Subtract, Divide, Hue, Saturation, Color, Luminosity. Each mixes the stroke with what is already drawn under it; over empty canvas a stroke paints as Normal.
- **2.7.1**: Open (and drag-and-drop) now also loads preset files, such as the one Export saves with "Also save the preset", instead of saying "missing strokes"; Presets > Load preset from file opens a drawing file as a drawing.
- **2.7.0**: electronic schematic symbols as shapes (resistor, capacitor, inductor, diode, LED, ground, transistor, IC chip with Sides = pins, op-amp, battery, switch, and Schematic for a random mix) and a Circuit path that wires them together: right-angle schematic wires or 45° PCB traces, with Branches tying parts to nearby wires (junction dots or pads). New Circuit brush category: Schematic, Resistor chain, RC ladder, Logic board, PCB traces, PCB chips, Blinkenlights, Grid circuit, Bare wires.
- **2.6.0**: reset buttons: each palette header resets its whole section, and each group heading resets just that group, back to the defaults (on phones, at the top of each tab).
- **2.5.0**: every section now hides settings that do nothing right now: Sides and Shape detail by shape, copy settings until Copies > 1, Outline shade / Fill opacity / Glow size / Drip length until their effect is on, grid settings until Snap to grid is on (Polar spokes for Polar, Big blocks for Square), Arc sweep for the circle guide, Grow settings while Grow in is on, color settings for the chosen Color from, Lens amount when a lens is on, symmetry settings for the chosen symmetry, Paper 2 for gradient paper, Choose brushes for my ✓ brushes, Edge threshold for Edges. Empty group headings hide too.
- **2.4.0**: Shape → Path shows only the settings the chosen path uses (for example Fan angle and Fan edge only for Radial arcs, Web reach and density only for Web and Fur).
- **2.3.0**: from a photo of the original app: Hex trail, Double hex trail and Hex glass brushes (flat-top hexagons at a fixed angle, stamped close together so their edges line up into cube shapes; Hex glass is the see-through filled version that builds facets where passes overlap). Hex glass no longer uses a grid.
- **2.2.0**: from the second and third videos: Square grids get Big blocks (some stamps fill a 2×2-cell block) with brushes Pixel blocks and Block rings. New Cube rings brush (thick cube outlines, try it over Iso cubes). New grid type Hex (flat top) and the Hex glass brush: see-through hexes a little bigger than their cells, so passes overlap into facets.
- **2.1.0**: from a video of the original app: Radial arcs get a Fan edge setting: Arcs, Straight (nested triangles), or Arcs in a triangle (the arcs are kept and a triangle outline follows the pen, kept on release); brushes Triangle arcs and Nested triangles.
- **2.0.0**: from screenshots of the original app: Radial arcs path (outline arcs or filled sectors, Fan angle); Long lines can go at a fixed angle or at random snapped angles with Width variety; gradient paper; brushes Radial arcs, Wide arcs, Big sector, Pac, Sector + arcs, Scaffold, Barcode, Fixed streaks, Orange scaffold.
- **1.9.0**: Glow (soft halo on any brush); Cube shapes (isometric lines, and solid with shaded top / left / right faces); Angle step (snap any rotation, e.g. 60° for isometric); Rays + Wedge = light beams; Rising needles mode for Long lines; brushes Glow cubes, Glow hex, Glow lines, Glow web, Skyline needles, Light fan, Cubes, Cube grid, Shaded cubes, Iso cubes, Iso faces, Iso shards, Iso slabs.
- **1.8.0**: Long lines / ladders path (Line length ×, Crosswise, Lines or Ladder boxes) and brushes Long lines, Streaks, Blueprint, Ladders, Ladder bundle, Box rails.
- **1.7.0**: Radar path (Deco Sketch's radial rays-and-arcs look) with Radar rays, Ray width and Ring spacing; Wedge (pie slice) shape; brushes Radar, Radar rings, Spider web, Sector fan, Radar web, Wedges, Diamond frames.
- **1.6.0**: grow-in animation (Smooth / Pop / Spin in, also in replays and videos); drips; grain and paper texture; Retro category (Big shards, Glass panes, Long bars, Thin rails, Rings, Bead rods, Drip shards, Drippy dots) and a Retro future palette.
- **1.5.0**: hex / triangle / polar grids with an on-screen grid; straight-line and circle / arc guides with angle snap (Shift = straight); shape sequences; lens stamps (photo inside shapes) and a Lens brush category; My brushes (save, update, rename, delete, export / import); new brushes Beads, Star & dot, Dot dash, Jewel chain, Triangle mosaic, Mandala, Petal rings; Hex mosaic now tiles on a true hex grid.
- **1.4.0**: Auto brush picks: mark brushes ✓ (use) or ✕ (never use) in the picker; new "Random: my ✓ brushes" option; ✕ applies to every random mode.
- **1.3.0**: dice on every section and subsection (curated random ranges; the top-bar Random uses them too); Auto section that traces the photo's contours with brushes, with an optional photo-mosaic base layer.
- **1.2.2**: credit to Ben Guerrette for Deco Sketch, made with his blessing, in the README and the in-app help.
- **1.2.1**: "Created with help from Claude AI" credit at the bottom of the app and this README.
- **1.2.0**: Art Deco: new category of 18 brushes, 10 Deco motif shapes, pinstripe outlines, metal sheen, tiered copies (Copy lift), frieze / Deco frame / speed-line paths, 4 Deco palettes. Deco brushes turn on left/right mirroring; other brushes turn it back off.
- **1.1.0**: from Jerry Jobe's Deco Sketch tutorial part 2: Echo path (rays from the last stroke's end, New line resets it), Next swatch color mode (each stroke / polyline side takes the next swatch), 16 swatch palettes, new brushes Echo burst, Echo dots, Radiating, Radial arcs, Slinky.
- **1.0.1**: Clear button in the top bar (and the Delete key) wipes the drawing but keeps the photo; Undo brings it back. Reset only resets settings.
- **1.0.0**: first release.

## License

MIT © 2026 Brad Stefanov (snicker02)

---

Created with help from Claude AI
