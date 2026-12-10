// Kosmema — the photo under the drawing: decoding, the GPU copy, and a CPU pyramid for colour sampling
// (a stamp in "photo" colour mode takes the average colour of the photo under it).
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)

export async function decodeImage(blob) {
  if (window.createImageBitmap) {
    try { return await createImageBitmap(blob, { imageOrientation: 'from-image' }); } catch (e) { /* fall back */ }
  }
  const url = URL.createObjectURL(blob);
  try {
    const img = new Image();
    img.decoding = 'async';
    img.src = url;
    await img.decode();
    return img;
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

function scaled(src, w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(src, 0, 0, w, h);
  return c;
}

export class Photo {
  // src: ImageBitmap | HTMLImageElement | canvas; maxTex: GPU limit
  constructor(src, maxTex) {
    const w0 = src.width || src.naturalWidth, h0 = src.height || src.naturalHeight;
    if (!w0 || !h0) throw new Error('That image has no pixels.');
    this.w = w0; this.h = h0;
    const k = Math.min(1, Math.min(maxTex, 4096) / Math.max(w0, h0));
    this.gpu = scaled(src, Math.max(1, Math.round(w0 * k)), Math.max(1, Math.round(h0 * k)));
    // CPU pyramid, level 0 at most 1024 on the long side
    const k0 = Math.min(1, 1024 / Math.max(w0, h0));
    let c = scaled(this.gpu, Math.max(1, Math.round(w0 * k0)), Math.max(1, Math.round(h0 * k0)));
    this.levels = [];
    for (;;) {
      this.levels.push({ w: c.width, h: c.height, d: c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data });
      if (c.width <= 2 && c.height <= 2) break;
      c = scaled(c, Math.max(1, c.width >> 1), Math.max(1, c.height >> 1));
    }
    this.pm = [1, 1, 0, 0];
  }
  get aspect() { return this.w / this.h; }

  // cover-fit the photo into a canvas of aspect A: photo uv = uv * pm.xy + pm.zw
  fit(A) {
    const P = this.aspect;
    let sx = 1, sy = 1;
    if (P > A) sx = A / P; else sy = P / A;
    this.pm = [sx, sy, 0.5 - 0.5 * sx, 0.5 - 0.5 * sy];
    return this.pm;
  }

  // canvas uv (0..1) + radius in canvas-width units -> [r,g,b] 0..1
  sample(u, v, rad) {
    const pm = this.pm;
    u = u * pm[0] + pm[2]; v = v * pm[1] + pm[3];
    const L0 = this.levels[0];
    const texels = rad * pm[0] * L0.w;
    let li = texels > 1 ? Math.floor(Math.log2(texels)) : 0;
    li = Math.max(0, Math.min(this.levels.length - 1, li));
    const L = this.levels[li];
    const x = Math.min(Math.max(u * L.w - 0.5, 0), L.w - 1), y = Math.min(Math.max(v * L.h - 0.5, 0), L.h - 1);
    const x0 = Math.floor(x), y0 = Math.floor(y), x1 = Math.min(x0 + 1, L.w - 1), y1 = Math.min(y0 + 1, L.h - 1);
    const fx = x - x0, fy = y - y0, d = L.d;
    const out = [0, 0, 0];
    const i00 = (y0 * L.w + x0) * 4, i10 = (y0 * L.w + x1) * 4, i01 = (y1 * L.w + x0) * 4, i11 = (y1 * L.w + x1) * 4;
    for (let c = 0; c < 3; c++) {
      const a = d[i00 + c] + (d[i10 + c] - d[i00 + c]) * fx;
      const b = d[i01 + c] + (d[i11 + c] - d[i01 + c]) * fx;
      out[c] = (a + (b - a) * fy) / 255;
    }
    return out;
  }

  // a JPEG of the photo for saved drawings
  dataURL(maxSide = 2048) {
    const k = Math.min(1, maxSide / Math.max(this.gpu.width, this.gpu.height));
    const c = k < 1 ? scaled(this.gpu, Math.round(this.gpu.width * k), Math.round(this.gpu.height * k)) : this.gpu;
    return c.toDataURL('image/jpeg', 0.9);
  }
}
