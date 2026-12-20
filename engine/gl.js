// Kosmema — WebGL1 renderer: the art layer (premultiplied RGBA texture at the canvas resolution), stamp batches
// drawn into it, the photo, and the composite shown on screen / read back for export and video.
// MIT License, Copyright (c) 2026 Brad Stefanov (snicker02)
import { STAMP_VS, STAMP_FS, VIEW_VS, VIEW_FS, BLEND_FS, PLANE_VS, PLANE_FS } from './shaders.js';
import { SEGMENT_ID } from './util.js';

const MAXQ = 16000;          // quads per draw call (Uint16 indices)
const FPV = 24;              // floats per vertex
const PAD = 1.5;             // anti-alias margin in pixels
// blend modes done in a shader pass (the rest are plain GL blend functions)
export const SHADER_BLENDS = { multiply: 1, overlay: 2, softlight: 3, hardlight: 4, darken: 5, lighten: 6, difference: 7, exclusion: 8,
  dodge: 9, burn: 10, subtract: 11, hue: 12, saturation: 13, color: 14, luminosity: 15, divide: 16 };

function compile(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src); gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error('Shader: ' + gl.getShaderInfoLog(s));
  return s;
}
function program(gl, vs, fs) {
  const p = gl.createProgram();
  gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vs));
  gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('Link: ' + gl.getProgramInfoLog(p));
  const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
  for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
  return { p, u };
}

export class Renderer {
  constructor(canvas) {
    const gl = canvas.getContext('webgl', { alpha: false, antialias: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
    if (!gl) throw new Error('WebGL is not available in this browser.');
    this.gl = gl; this.canvas = canvas;
    this.stamp = program(gl, STAMP_VS, STAMP_FS);
    this.view = program(gl, VIEW_VS, VIEW_FS);
    this.blendP = program(gl, VIEW_VS, BLEND_FS);
    this.planeP = program(gl, PLANE_VS, PLANE_FS);
    this.scratch = null;   // { top, base } at the size of the last target blended into
    this.anim = null;
    this.cam3 = null;        // 3D view: stamps placed on a layer plane in perspective (drawStamps3D)
    this.obl = [0, 0];       // 2D: height drawn as an offset in this direction (per pixel of height)
    this.packs = new Set();
    this.attr = ['a_pos', 'a_loc', 'a_col', 'a_shp', 'a_ex', 'a_dec', 'a_ctr'].map((n) => gl.getAttribLocation(this.stamp.p, n));
    this.sizes = [4, 2, 4, 4, 4, 4, 2];   // a_pos: x, y (px), height above the layer (px), upright (0/1)
    this.quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    this.vbo = gl.createBuffer();
    this.verts = new Float32Array(MAXQ * 4 * FPV);
    this.ibo = gl.createBuffer();
    const idx = new Uint16Array(MAXQ * 6);
    for (let q = 0; q < MAXQ; q++) { const v = q * 4, i = q * 6; idx[i] = v; idx[i + 1] = v + 1; idx[i + 2] = v + 2; idx[i + 3] = v + 2; idx[i + 4] = v + 1; idx[i + 5] = v + 3; }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, idx, gl.STATIC_DRAW);
    const vp = gl.getParameter(gl.MAX_VIEWPORT_DIMS);
    this.maxSize = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), vp[0], vp[1], 8192);
    this.photoTex = this._tex(1, 1, new Uint8Array([0, 0, 0, 255]));
    this.hasPhoto = false;
    this.art = this.makeTarget(4, 4);
    this.lost = false;
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
  }

  _tex(w, h, data) {
    const gl = this.gl, t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data || null);
    return t;
  }
  makeTarget(w, h) {
    const gl = this.gl;
    const tex = this._tex(w, h, null);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.deleteFramebuffer(fb); gl.deleteTexture(tex);
      throw new Error('Could not make a ' + w + ' × ' + h + ' render target.');
    }
    const t = { tex, fb, w, h };
    this.clear(t);
    return t;
  }
  freeTarget(t) { if (!t) return; const gl = this.gl; gl.deleteFramebuffer(t.fb); gl.deleteTexture(t.tex); }
  clear(t) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.viewport(0, 0, t.w, t.h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  }
  setArtSize(w, h) {
    if (this.art.w === w && this.art.h === h) { this.clear(this.art); return; }
    const old = this.art;
    this.art = this.makeTarget(w, h);
    this.freeTarget(old);
  }

  setPhoto(src) {
    const gl = this.gl;
    gl.bindTexture(gl.TEXTURE_2D, this.photoTex);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    this.hasPhoto = true;
  }
  clearPhoto() { this.hasPhoto = false; }

  _blend(mode) {
    const gl = this.gl;
    gl.enable(gl.BLEND);
    if (mode === 'erase') gl.blendFuncSeparate(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA, gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    else if (mode === 'add') gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else if (mode === 'screen') gl.blendFuncSeparate(gl.ONE, gl.ONE_MINUS_SRC_COLOR, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    else gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  // stamps (su units) -> quads in pixels (S = pixels per su)
  _fill(stamps, from, S) {
    const V = this.verts;
    let q = 0, i = from;
    const put = (o, x, y, z, up, lx, ly, st, sh, ex, dc, qx, qy) => {
      V[o] = x; V[o + 1] = y; V[o + 2] = z; V[o + 3] = up; V[o + 4] = lx; V[o + 5] = ly;
      V[o + 6] = st.col[0]; V[o + 7] = st.col[1]; V[o + 8] = st.col[2]; V[o + 9] = st.a;
      V[o + 10] = sh[0]; V[o + 11] = sh[1]; V[o + 12] = sh[2]; V[o + 13] = sh[3];
      V[o + 14] = ex[0]; V[o + 15] = ex[1]; V[o + 16] = ex[2]; V[o + 17] = ex[3];
      V[o + 18] = dc[0]; V[o + 19] = dc[1]; V[o + 20] = dc[2]; V[o + 21] = dc[3];
      V[o + 22] = qx; V[o + 23] = qy;
    };
    const SEGDEC = [1, 0, 0, 0];
    const pad = PAD / S;
    for (; i < stamps.length && q < MAXQ; i++) {
      let st = stamps[i];
      let cx, cy, hx, hy, unit, rot, sh, ex, dc = SEGDEC, flip = false;
      const gr = st.glow || 0;   // glow radius (su): the quad grows to hold the halo
      if (st.k === 1) {
        const dx = st.x2 - st.x, dy = st.y2 - st.y, L = Math.hypot(dx, dy) / 2;
        let rw = st.w / 2, a = st.a;
        if (rw * S < 0.5) { a *= (rw * S) / 0.5; rw = 0.5 / S; }
        if (a <= 0.002) continue;
        cx = (st.x + st.x2) / 2; cy = (st.y + st.y2) / 2;
        rot = Math.atan2(dy, dx); unit = rw;
        hx = L + rw + pad + gr; hy = rw + pad + gr;
        if (gr) dc = [1, 0, 0, gr / rw];
        sh = [SEGMENT_ID, 0, 1, L / rw]; ex = [rw * S, 1, 1, 0];
        if (a !== st.a) st = Object.assign({}, st, { a });
      } else {
        if (st.r * S < 0.35 || st.a <= 0.002) continue;
        cx = st.x; cy = st.y; rot = st.rot; unit = st.r; flip = st.flip;
        const ow = st.wl / 2;
        hx = st.r * st.asp * 1.2 + ow + pad + gr; hy = st.r * 1.2 + ow + pad + gr;
        sh = [st.id, st.wl / st.r, st.fa, st.sp]; ex = [st.r * S * (flip ? -1 : 1), st.shade, st.asp, st.sides];   // sign = mirrored copy
        dc = [st.stripes || 1, ((st.wl || 0) / st.r) * (1 + (st.gap || 0)), st.metal || 0, gr / st.r];
      }
      const c = Math.cos(rot), s = Math.sin(rot), lx = hx / unit, ly = hy / unit, fx = flip ? -1 : 1;
      const o = q * 4 * FPV, zp = (st.z || 0) * S, up = st.up ? 1 : 0;
      for (let v = 0; v < 4; v++) {
        const sx = v & 1 ? 1 : -1, sy = v & 2 ? 1 : -1;
        const ox = sx * hx, oy = sy * hy;
        put(o + v * FPV, (cx + ox * c - oy * s) * S, (cy + ox * s + oy * c) * S, zp, up, sx * lx * fx, sy * ly, st, sh, ex, dc, cx * S, cy * S);
      }
      q++;
    }
    return { q, next: i };
  }

  // lens: { mode (0 off .. 7), amt } for photo-filled stamps; tres: size of the layer the positions refer to
  _drawStampList(stamps, S, xf, pxs, lens, tres) {
    const gl = this.gl, P = this.stamp;
    gl.useProgram(P.p);
    gl.uniform4fv(P.u.u_xf, xf);
    gl.uniform1f(P.u.u_pxs, pxs);
    const lm = lens && this.hasPhoto ? lens.mode : 0;
    gl.uniform1f(P.u.u_glow, lens && lens.glow ? lens.glow : 0);
    gl.uniform1f(P.u.u_lens, lm);
    gl.uniform1f(P.u.u_lensAmt, lens ? lens.amt : 0);
    gl.uniform4fv(P.u.u_pm, (lens && lens.pm) || [1, 1, 0, 0]);
    gl.uniform2f(P.u.u_tres, tres[0], tres[1]);
    gl.uniform1i(P.u.u_photo, 1);
    const an = this.anim;
    gl.uniform4f(P.u.u_an, an ? an.t : 0, an ? an.spin : 0, an ? an.pulse : 0, an ? an.speed : 0);
    gl.uniform4f(P.u.u_an2, an ? an.twinkle : 0, an ? an.hue : 0, an ? an.vary : 0, an ? 1 : 0);
    gl.uniform3f(P.u.u_an3, tres[0] / 2, tres[1] / 2, Math.max(tres[0], tres[1]) * 0.45);
    const c3 = this.cam3;
    gl.uniform1f(P.u.u_on3, c3 ? 1 : 0);
    if (c3) { gl.uniformMatrix4fv(P.u.u_mvp3, false, c3.mvp); gl.uniform4f(P.u.u_pl3, c3.hx, c3.hy, c3.z, c3.wpp); gl.uniform2f(P.u.u_art3, tres[0], tres[1]); }
    gl.uniform2f(P.u.u_obl, this.obl[0], this.obl[1]);
    gl.uniform1f(P.u.u_a3, c3 && c3.a != null ? c3.a : 1);
    const f3 = (c3 && c3.fog) || [0, 0, 0, 0];
    gl.uniform4f(P.u.u_fog3, f3[0], f3[1], f3[2], f3[3]);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.photoTex); gl.activeTexture(gl.TEXTURE0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.ibo);
    for (let k = 0; k < 7; k++) gl.enableVertexAttribArray(this.attr[k]);
    const bindAttrs = () => {
      let off = 0;
      for (let k = 0; k < 7; k++) {
        gl.vertexAttribPointer(this.attr[k], this.sizes[k], gl.FLOAT, false, FPV * 4, off * 4);
        off += this.sizes[k];
      }
    };
    // a kept list (living animation redraws it every frame) is packed once into its own GPU buffers
    const pk = stamps._keep ? stamps._pk : null;
    if (pk && pk.S === S) {
      for (const c of pk.chunks) { gl.bindBuffer(gl.ARRAY_BUFFER, c.buf); bindAttrs(); gl.drawElements(gl.TRIANGLES, c.q * 6, gl.UNSIGNED_SHORT, 0); }
    } else {
      if (stamps._keep) { if (stamps._pk) this.freePack(stamps); stamps._pk = { S, chunks: [] }; this.packs.add(stamps._pk); }
      let from = 0;
      while (from < stamps.length) {
        const { q, next } = this._fill(stamps, from, S);
        from = next;
        if (!q) continue;
        const data = this.verts.subarray(0, q * 4 * FPV);
        if (stamps._keep) {
          const buf = gl.createBuffer();
          gl.bindBuffer(gl.ARRAY_BUFFER, buf);
          gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
          stamps._pk.chunks.push({ buf, q });
        } else {
          gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
          gl.bufferData(gl.ARRAY_BUFFER, data, gl.STREAM_DRAW);
        }
        bindAttrs();
        gl.drawElements(gl.TRIANGLES, q * 6, gl.UNSIGNED_SHORT, 0);
      }
    }
    for (let k = 0; k < 7; k++) gl.disableVertexAttribArray(this.attr[k]);
  }

  // 3D view: stamps with height, drawn straight to the target in perspective on their layer's plane.
  // cam = { mvp, hx, hy, z (layer plane), wpp (world units per art pixel), a (opacity), fog [r, g, b, amount] }; positions are art pixels (tres = art size)
  drawStamps3D(stamps, S, blend, target, w, h, cam, lens, tres) {
    if (!stamps || !stamps.length) return;
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, w, h);
    this._blend(blend === 'add' || blend === 'screen' || blend === 'erase' ? blend : 'normal');
    this.cam3 = cam;
    this._drawStampList(stamps, S, [1, 1, 0, 0], 1, lens, tres);
    this.cam3 = null;
    gl.disable(gl.BLEND);
  }

  // living animation: uniforms for every stamp drawn until setAnim(null)
  setAnim(a) { this.anim = a || null; }
  freePack(stamps) {
    const pk = stamps && stamps._pk;
    if (!pk) return;
    for (const c of pk.chunks) this.gl.deleteBuffer(c.buf);
    this.packs.delete(pk);
    stamps._pk = null;
  }
  freeAllPacks() {
    for (const pk of this.packs) for (const c of pk.chunks) this.gl.deleteBuffer(c.buf);
    this.packs.clear();
  }

  // draw into a target (default: the art layer); S = pixels per su of that target
  drawStamps(stamps, S, blend, target, lens) {
    if (!stamps || !stamps.length) return;
    if (SHADER_BLENDS[blend]) { this._drawBlended(stamps, S, SHADER_BLENDS[blend], target || this.art, lens); return; }
    const gl = this.gl, t = target || this.art;
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.viewport(0, 0, t.w, t.h);
    this._blend(blend);
    this._drawStampList(stamps, S, [2 / t.w, 2 / t.h, -1, -1], 1, blend === 'erase' ? null : lens, [t.w, t.h]);
    gl.disable(gl.BLEND);
  }

  // a whole layer (drawn on its own in src) mixed into t with a blend mode (0 normal … 18 add) and an opacity
  compositeLayer(src, t, mode, op) {
    const gl = this.gl;
    let sc = this.scratch;
    if (!sc || sc.top.w !== t.w || sc.top.h !== t.h) {
      if (sc) { this.freeTarget(sc.top); this.freeTarget(sc.base); }
      sc = this.scratch = { top: this.makeTarget(t.w, t.h), base: this.makeTarget(t.w, t.h) };
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.bindTexture(gl.TEXTURE_2D, sc.base.tex);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 0, 0, t.w, t.h);
    const P = this.blendP;
    gl.viewport(0, 0, t.w, t.h);
    gl.disable(gl.BLEND);
    gl.useProgram(P.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sc.base.tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, src.tex);
    gl.uniform1i(P.u.u_base, 0); gl.uniform1i(P.u.u_top, 1);
    gl.uniform2f(P.u.u_res, t.w, t.h);
    gl.uniform1f(P.u.u_mode, mode);
    gl.uniform1f(P.u.u_op, op);
    const loc = gl.getAttribLocation(P.p, 'a_pos');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(loc);
    gl.activeTexture(gl.TEXTURE0);
  }

  // shader blend modes: the batch goes onto a clear scratch layer, then one pass mixes it into the target.
  // Everything is clipped (scissor) to the batch's bounding box, so a small stroke stays cheap on a big canvas.
  _drawBlended(stamps, S, mode, t, lens) {
    const gl = this.gl;
    let sc = this.scratch;
    if (!sc || sc.top.w !== t.w || sc.top.h !== t.h) {
      if (sc) { this.freeTarget(sc.top); this.freeTarget(sc.base); }
      sc = this.scratch = { top: this.makeTarget(t.w, t.h), base: this.makeTarget(t.w, t.h) };
    }
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    const grow = this.anim ? 1 + this.anim.pulse : 1;   // living animation: pulsing shapes reach further
    for (const st of stamps) {
      const g = st.glow || 0;
      if (st.k === 1) {
        const m = st.w / 2 + g;
        x0 = Math.min(x0, st.x - m, st.x2 - m); x1 = Math.max(x1, st.x + m, st.x2 + m);
        y0 = Math.min(y0, st.y - m, st.y2 - m); y1 = Math.max(y1, st.y + m, st.y2 + m);
      } else {
        const m = (Math.hypot(st.r * (st.asp || 1) * 1.2, st.r * 1.2) + (st.wl || 0) + g) * grow;
        x0 = Math.min(x0, st.x - m); x1 = Math.max(x1, st.x + m); y0 = Math.min(y0, st.y - m); y1 = Math.max(y1, st.y + m);
      }
    }
    const bx = Math.max(0, Math.floor(x0 * S) - 3), by = Math.max(0, Math.floor(y0 * S) - 3);
    const bw = Math.min(t.w, Math.ceil(x1 * S) + 3) - bx, bh = Math.min(t.h, Math.ceil(y1 * S) + 3) - by;
    if (bw <= 0 || bh <= 0) return;
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(bx, by, bw, bh);
    // 1. the batch alone, painted Normal on the clear scratch layer
    gl.bindFramebuffer(gl.FRAMEBUFFER, sc.top.fb);
    gl.viewport(0, 0, t.w, t.h);
    gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    this._blend('normal');
    this._drawStampList(stamps, S, [2 / t.w, 2 / t.h, -1, -1], 1, lens, [t.w, t.h]);
    gl.disable(gl.BLEND);
    // 2. a copy of the target as it was
    gl.bindFramebuffer(gl.FRAMEBUFFER, t.fb);
    gl.bindTexture(gl.TEXTURE_2D, sc.base.tex);
    gl.copyTexSubImage2D(gl.TEXTURE_2D, 0, bx, by, bx, by, bw, bh);
    // 3. mix them back into the target
    const P = this.blendP;
    gl.viewport(0, 0, t.w, t.h);
    gl.useProgram(P.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, sc.base.tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, sc.top.tex);
    gl.uniform1i(P.u.u_base, 0); gl.uniform1i(P.u.u_top, 1);
    gl.uniform2f(P.u.u_res, t.w, t.h);
    gl.uniform1f(P.u.u_mode, mode);
    gl.uniform1f(P.u.u_op, 1);
    const loc = gl.getAttribLocation(P.p, 'a_pos');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(loc);
    gl.activeTexture(gl.TEXTURE0);
    gl.disable(gl.SCISSOR_TEST);
  }

  // composite: o = { bg:[r,g,b], photoA, pm:[sx,sy,ox,oy], paste:[r,g,b], off:[x,y,zoom], art (target), artOn }
  composite(target, w, h, o) {
    const gl = this.gl, P = this.view, art = o.art || this.art;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    gl.useProgram(P.p);
    gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, art.tex);
    gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.photoTex);
    gl.uniform1i(P.u.u_art, 0); gl.uniform1i(P.u.u_photo, 1);
    gl.uniform2f(P.u.u_res, art.w, art.h);
    gl.uniform3fv(P.u.u_off, o.off);
    gl.uniform1f(P.u.u_ch, target ? 0 : h);
    gl.uniform1f(P.u.u_yflip, target ? 1 : -1);
    gl.uniform3fv(P.u.u_bg, o.bg);
    gl.uniform1f(P.u.u_pa, o.photoA);
    gl.uniform4fv(P.u.u_pm, o.pm || [1, 1, 0, 0]);
    gl.uniform1f(P.u.u_hasPhoto, this.hasPhoto ? 1 : 0);
    gl.uniform3fv(P.u.u_paste, o.paste || [0.1, 0.1, 0.11]);
    gl.uniform1f(P.u.u_artOn, o.artOn === false ? 0 : 1);
    gl.uniform1f(P.u.u_grain, o.grain || 0);
    gl.uniform3fv(P.u.u_bg2, o.bg2 || o.bg);
    gl.uniform1f(P.u.u_bgMode, o.bgMode || 0);
    gl.uniform1f(P.u.u_mottle, o.mottle || 0);
    const loc = gl.getAttribLocation(P.p, 'a_pos');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disableVertexAttribArray(loc);
    gl.activeTexture(gl.TEXTURE0);
  }

  // stamps drawn straight onto the screen over the composite (previews)
  overlay(stamps, S, view, lens) {
    if (!stamps || !stamps.length) return;
    const gl = this.gl, cw = this.canvas.width, ch = this.canvas.height, z = view.z;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, cw, ch);
    this._blend('normal');
    this._drawStampList(stamps, S, [2 * z / cw, -2 * z / ch, 2 * view.ox / cw - 1, 1 - 2 * view.oy / ch], z, lens, [this.art.w, this.art.h]);
    gl.disable(gl.BLEND);
  }

  // stamps over a composited target whose pixels map to the art by scale k (recording frames)
  overlayTo(target, stamps, S, k, lens) {
    if (!stamps || !stamps.length) return;
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
    gl.viewport(0, 0, target.w, target.h);
    this._blend('normal');
    this._drawStampList(stamps, S, [2 * k / target.w, 2 * k / target.h, -1, -1], k, lens, [this.art.w, this.art.h]);
    gl.disable(gl.BLEND);
  }

  read(target) {
    const gl = this.gl, px = new Uint8Array(target.w * target.h * 4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, target.fb);
    gl.readPixels(0, 0, target.w, target.h, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  }
  readScreen(x, y) {
    const gl = this.gl, px = new Uint8Array(4);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.readPixels(x, this.canvas.height - 1 - y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    return px;
  }

  // full-size render: drawAll(target, S) draws every stroke into a fresh transparent layer of w × h
  renderPixels(w, h, drawAll, o) {
    const layer = this.makeTarget(w, h);
    let out = null;
    try {
      drawAll(layer, Math.min(w, h));
      out = this.makeTarget(w, h);
      this.composite(out, w, h, Object.assign({}, o, { art: layer, off: [0, 0, 1] }));
      return this.read(out);
    } finally {
      this.freeTarget(layer); this.freeTarget(out);
      if (this.scratch && this.scratch.top.w === w && this.scratch.top.h === h && (w !== this.art.w || h !== this.art.h)) {
        this.freeTarget(this.scratch.top); this.freeTarget(this.scratch.base); this.scratch = null;   // export-size scratch: let it go
      }
    }
  }
  // 3D view: planes [{ tex, z, scale, rot, a, fog }] drawn far to near over whatever is in the target.
  // o = { mvp: Float32Array(16), half: [hx, hy], fog: [r, g, b] }
  drawPlanes(target, w, h, planes, o) {
    const gl = this.gl, P = this.planeP;
    gl.bindFramebuffer(gl.FRAMEBUFFER, target ? target.fb : null);
    gl.viewport(0, 0, w, h);
    gl.enable(gl.BLEND); gl.blendEquation(gl.FUNC_ADD); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.useProgram(P.p);
    gl.uniformMatrix4fv(P.u.u_mvp, false, o.mvp);
    gl.uniform2f(P.u.u_half, o.half[0], o.half[1]);
    gl.uniform3fv(P.u.u_fog, o.fog);
    gl.uniform1i(P.u.u_tex, 0);
    gl.activeTexture(gl.TEXTURE0);
    const loc = gl.getAttribLocation(P.p, 'a_pos');
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quad);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    for (const q of planes) {
      gl.bindTexture(gl.TEXTURE_2D, q.tex);
      gl.uniform3f(P.u.u_pl, q.z, q.scale, q.rot);
      gl.uniform1f(P.u.u_a, q.a);
      gl.uniform1f(P.u.u_fogK, q.fog);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    gl.disableVertexAttribArray(loc);
    gl.disable(gl.BLEND);
  }

  // the current art layer composited at w × h (video frames)
  frame(w, h, o, target) {
    this.composite(target, w, h, Object.assign({}, o, { off: [0, 0, w / this.art.w] }));
    return this.read(target);
  }
}
