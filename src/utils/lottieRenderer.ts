/**
 * Zero-dependency, lightweight Lottie JSON validator & Canvas 2D player utilities.
 * Supports standard Bodymovin / LottieFiles JSON documents (shape layers `ty: 4`,
 * solid layers `ty: 1`, ellipses `el`, rounded rects `rc`, bezier paths `sh`,
 * fills `fl`, strokes `st`, and keyframed layer/group transforms) plus `.lottie`
 * ZIP containers (using native browser DecompressionStream or stored entries).
 */

export type LottieJsonDoc = Record<string, any>;

export interface LottieValidationResult {
  valid: boolean;
  reason?: string;
  width?: number;
  height?: number;
  frameRate?: number;
  inPoint?: number;
  outPoint?: number;
  layerCount?: number;
}

export function isValidLottieJsonObject(doc: unknown): LottieValidationResult {
  if (!doc || typeof doc !== 'object' || Array.isArray(doc)) {
    return { valid: false, reason: 'Lottie payload must be a JSON object.' };
  }
  const obj = doc as Record<string, unknown>;
  const layers = obj.layers;
  const w = Number(obj.w);
  const h = Number(obj.h);
  const fr = Number(obj.fr);
  const ip = Number(obj.ip ?? 0);
  const op = Number(obj.op ?? 60);
  if (!Array.isArray(layers)) {
    return { valid: false, reason: 'Missing required Lottie "layers" array.' };
  }
  if (!Number.isFinite(w) || w <= 0 || !Number.isFinite(h) || h <= 0) {
    return { valid: false, reason: 'Missing valid Lottie canvas dimensions ("w" and "h").' };
  }
  return {
    valid: true,
    width: w,
    height: h,
    frameRate: Number.isFinite(fr) && fr > 0 ? fr : 60,
    inPoint: Number.isFinite(ip) ? ip : 0,
    outPoint: Number.isFinite(op) && op > ip ? op : ip + 60,
    layerCount: layers.length,
  };
}

export function isLottieFilename(filename: string): boolean {
  return /\.(lottie|json)$/i.test(String(filename || '').trim());
}

/**
 * Built-in valid Lottie 5.7.4 vector animation JSON seeded into the Media Library
 * so users immediately have a playable Lottie file in Media Library and can upload more.
 */
export const SAMPLE_LOTTIE_ORBIT_JSON = {
  v: '5.7.4',
  nm: 'Verselio Orbital Pulse',
  fr: 60,
  ip: 0,
  op: 120,
  w: 240,
  h: 240,
  ddd: 0,
  assets: [],
  layers: [
    {
      ddd: 0,
      ind: 1,
      ty: 4,
      nm: 'Outer Ring',
      sr: 1,
      ks: {
        o: { a: 0, k: 38 },
        r: { a: 1, k: [{ t: 0, s: [0], e: [360] }, { t: 120, s: [360] }] },
        p: { a: 0, k: [120, 120, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [164, 164] } },
            { ty: 'st', c: { a: 0, k: [0.22, 0.74, 0.97, 1] }, o: { a: 0, k: 100 }, w: { a: 0, k: 4 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 120,
      st: 0,
    },
    {
      ddd: 0,
      ind: 2,
      ty: 4,
      nm: 'Orbiting Satellite',
      sr: 1,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 1, k: [{ t: 0, s: [0], e: [360] }, { t: 120, s: [360] }] },
        p: { a: 0, k: [120, 120, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: { a: 0, k: [100, 100, 100] },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'el', p: { a: 0, k: [82, 0] }, s: { a: 0, k: [22, 22] } },
            { ty: 'fl', c: { a: 0, k: [0.22, 0.74, 0.97, 1] }, o: { a: 0, k: 100 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
        {
          ty: 'gr',
          it: [
            { ty: 'el', p: { a: 0, k: [-54, 0] }, s: { a: 0, k: [14, 14] } },
            { ty: 'fl', c: { a: 0, k: [0.51, 0.55, 0.97, 1] }, o: { a: 0, k: 100 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 120,
      st: 0,
    },
    {
      ddd: 0,
      ind: 3,
      ty: 4,
      nm: 'Pulsing Core',
      sr: 1,
      ks: {
        o: { a: 1, k: [{ t: 0, s: [65], e: [100] }, { t: 60, s: [100], e: [65] }, { t: 120, s: [65] }] },
        r: { a: 0, k: 0 },
        p: { a: 0, k: [120, 120, 0] },
        a: { a: 0, k: [0, 0, 0] },
        s: {
          a: 1,
          k: [
            { t: 0, s: [82, 82, 100], e: [118, 118, 100] },
            { t: 60, s: [118, 118, 100], e: [82, 82, 100] },
            { t: 120, s: [82, 82, 100] },
          ],
        },
      },
      shapes: [
        {
          ty: 'gr',
          it: [
            { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [48, 48] } },
            { ty: 'fl', c: { a: 0, k: [0.38, 0.65, 0.98, 1] }, o: { a: 0, k: 100 } },
            { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } },
          ],
        },
      ],
      ip: 0,
      op: 120,
      st: 0,
    },
  ],
};

function evalLottieProp(prop: any, frame: number, fallback: any): any {
  if (!prop) return fallback;
  if (typeof prop === 'number' || Array.isArray(prop)) return prop;
  if (!prop.a || !Array.isArray(prop.k)) {
    return prop.k !== undefined ? prop.k : fallback;
  }
  const kfs = prop.k;
  if (kfs.length === 0) return fallback;
  if (typeof kfs[0] === 'number') return kfs;
  if (frame <= (kfs[0].t ?? 0)) return kfs[0].s ?? fallback;
  for (let i = 0; i < kfs.length - 1; i++) {
    const a = kfs[i];
    const b = kfs[i + 1];
    const t0 = Number(a.t ?? 0);
    const t1 = Number(b.t ?? t0 + 1);
    if (frame >= t0 && frame <= t1) {
      const span = Math.max(0.0001, t1 - t0);
      const rawT = Math.max(0, Math.min(1, (frame - t0) / span));
      const t = rawT * rawT * (3 - 2 * rawT);
      const sVal = a.s ?? fallback;
      const eVal = a.e ?? b.s ?? sVal;
      if (Array.isArray(sVal) && Array.isArray(eVal)) {
        return sVal.map((v: number, idx: number) => v + ((eVal[idx] ?? v) - v) * t);
      }
      if (typeof sVal === 'number' && typeof eVal === 'number') {
        return sVal + (eVal - sVal) * t;
      }
      return sVal;
    }
  }
  const last = kfs[kfs.length - 1];
  return last.s ?? last.e ?? fallback;
}

function lottieColorToCss(colorArr: any, fallback: string): string {
  if (!Array.isArray(colorArr) || colorArr.length < 3) return fallback;
  const maxC = Math.max(colorArr[0], colorArr[1], colorArr[2]);
  const mult = maxC <= 1.01 ? 255 : 1;
  const r = Math.round(Math.max(0, Math.min(255, colorArr[0] * mult)));
  const g = Math.round(Math.max(0, Math.min(255, colorArr[1] * mult)));
  const b = Math.round(Math.max(0, Math.min(255, colorArr[2] * mult)));
  return `rgb(${r},${g},${b})`;
}

function renderShapeItems(
  ctx: CanvasRenderingContext2D,
  items: any[],
  frame: number,
  fallbackColor: string
): void {
  if (!Array.isArray(items)) return;
  let fillStyle: string | null = null;
  let fillOpacity = 1;
  let strokeStyle: string | null = null;
  let strokeOpacity = 1;
  let strokeWidth = 2;
  const shapes: any[] = [];

  let tr: any = null;
  for (const it of items) {
    if (!it || it.hd) continue;
    if (it.ty === 'tr') tr = it;
    else if (it.ty === 'fl') {
      fillStyle = lottieColorToCss(evalLottieProp(it.c, frame, null), fallbackColor);
      const fo = evalLottieProp(it.o, frame, 100);
      fillOpacity = (Array.isArray(fo) ? fo[0] : fo) / 100;
    } else if (it.ty === 'st') {
      strokeStyle = lottieColorToCss(evalLottieProp(it.c, frame, null), fallbackColor);
      const so = evalLottieProp(it.o, frame, 100);
      strokeOpacity = (Array.isArray(so) ? so[0] : so) / 100;
      const sw = evalLottieProp(it.w, frame, 2);
      strokeWidth = Math.max(0.5, Number(Array.isArray(sw) ? sw[0] : sw) || 2);
    } else {
      shapes.push(it);
    }
  }

  ctx.save();
  if (tr) {
    const p = evalLottieProp(tr.p, frame, [0, 0]);
    const a = evalLottieProp(tr.a, frame, [0, 0]);
    const s = evalLottieProp(tr.s, frame, [100, 100]);
    const r = evalLottieProp(tr.r, frame, 0);
    const o = evalLottieProp(tr.o, frame, 100);
    const rot = Number(Array.isArray(r) ? r[0] : r) || 0;
    const op = Math.max(0, Math.min(1, (Number(Array.isArray(o) ? o[0] : o) || 100) / 100));
    ctx.globalAlpha *= op;
    ctx.translate(Number(p[0]) || 0, Number(p[1]) || 0);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale((Number(s[0]) || 100) / 100, (Number(s[1]) || 100) / 100);
    ctx.translate(-(Number(a[0]) || 0), -(Number(a[1]) || 0));
  }

  for (const sh of shapes) {
    if (sh.ty === 'gr') {
      renderShapeItems(ctx, sh.it || [], frame, fallbackColor);
      continue;
    }
    ctx.beginPath();
    if (sh.ty === 'el') {
      const p = evalLottieProp(sh.p, frame, [0, 0]);
      const s = evalLottieProp(sh.s, frame, [40, 40]);
      ctx.ellipse(
        Number(p[0]) || 0,
        Number(p[1]) || 0,
        Math.abs(Number(s[0]) || 0) / 2,
        Math.abs(Number(s[1]) || 0) / 2,
        0,
        0,
        Math.PI * 2
      );
    } else if (sh.ty === 'rc') {
      const p = evalLottieProp(sh.p, frame, [0, 0]);
      const s = evalLottieProp(sh.s, frame, [40, 40]);
      const rr = evalLottieProp(sh.r, frame, 0);
      const w = Number(s[0]) || 0;
      const h = Number(s[1]) || 0;
      const x = (Number(p[0]) || 0) - w / 2;
      const y = (Number(p[1]) || 0) - h / 2;
      const rad = Math.min(Math.abs(w) / 2, Math.abs(h) / 2, Math.max(0, Number(Array.isArray(rr) ? rr[0] : rr) || 0));
      if (rad > 0 && typeof ctx.roundRect === 'function') {
        ctx.roundRect(x, y, w, h, rad);
      } else {
        ctx.rect(x, y, w, h);
      }
    } else if (sh.ty === 'sh') {
      const pathObj = evalLottieProp(sh.ks, frame, null);
      const verts = pathObj?.v;
      const inT = pathObj?.i || [];
      const outT = pathObj?.o || [];
      if (Array.isArray(verts) && verts.length > 0) {
        ctx.moveTo(verts[0][0], verts[0][1]);
        for (let i = 1; i < verts.length; i++) {
          const prev = verts[i - 1];
          const curr = verts[i];
          const oPt = outT[i - 1] || [0, 0];
          const iPt = inT[i] || [0, 0];
          ctx.bezierCurveTo(
            prev[0] + oPt[0],
            prev[1] + oPt[1],
            curr[0] + iPt[0],
            curr[1] + iPt[1],
            curr[0],
            curr[1]
          );
        }
        if (pathObj.c) {
          const last = verts[verts.length - 1];
          const first = verts[0];
          const oPt = outT[verts.length - 1] || [0, 0];
          const iPt = inT[0] || [0, 0];
          ctx.bezierCurveTo(
            last[0] + oPt[0],
            last[1] + oPt[1],
            first[0] + iPt[0],
            first[1] + iPt[1],
            first[0],
            first[1]
          );
          ctx.closePath();
        }
      }
    } else if (sh.ty === 'sr') {
      const p = evalLottieProp(sh.p, frame, [0, 0]);
      const pts = Math.max(3, Math.round(Number(evalLottieProp(sh.pt, frame, 5)) || 5));
      const orVal = Number(evalLottieProp(sh.or, frame, 40)) || 40;
      const irVal = Number(evalLottieProp(sh.ir, frame, orVal * 0.5)) || orVal * 0.5;
      const isStar = sh.sy !== 2;
      const total = isStar ? pts * 2 : pts;
      for (let i = 0; i < total; i++) {
        const rad = isStar && i % 2 === 1 ? irVal : orVal;
        const ang = (i / total) * Math.PI * 2 - Math.PI / 2;
        const vx = (Number(p[0]) || 0) + Math.cos(ang) * rad;
        const vy = (Number(p[1]) || 0) + Math.sin(ang) * rad;
        if (i === 0) ctx.moveTo(vx, vy);
        else ctx.lineTo(vx, vy);
      }
      ctx.closePath();
    }

    if (fillStyle) {
      ctx.save();
      ctx.globalAlpha *= fillOpacity;
      ctx.fillStyle = fillStyle;
      ctx.fill();
      ctx.restore();
    }
    if (strokeStyle) {
      ctx.save();
      ctx.globalAlpha *= strokeOpacity;
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = strokeWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
      ctx.restore();
    }
  }
  ctx.restore();
}

export function renderLottieDocFrame(
  ctx: CanvasRenderingContext2D,
  doc: any,
  progress01: number,
  accentColor = '#38bdf8'
): boolean {
  if (!doc || !Array.isArray(doc.layers)) return false;
  const dw = Number(doc.w) || 240;
  const dh = Number(doc.h) || 240;
  const ip = Number(doc.ip ?? 0);
  const op = Number(doc.op ?? 60);
  const frame = ip + Math.max(0, Math.min(1, progress01)) * Math.max(1, op - ip);
  const cw = ctx.canvas.width;
  const ch = ctx.canvas.height;
  ctx.clearRect(0, 0, cw, ch);

  const scale = Math.min(cw / dw, ch / dh);
  const ox = (cw - dw * scale) / 2;
  const oy = (ch - dh * scale) / 2;

  ctx.save();
  ctx.translate(ox, oy);
  ctx.scale(scale, scale);

  // Lottie draws layers from bottom (end of array) to top (index 0)
  for (let i = doc.layers.length - 1; i >= 0; i--) {
    const layer = doc.layers[i];
    if (!layer || layer.hd) continue;
    const lip = Number(layer.ip ?? ip);
    const lop = Number(layer.op ?? op);
    if (frame < lip || frame > lop) continue;

    ctx.save();
    const ks = layer.ks || {};
    const p = evalLottieProp(ks.p, frame, [0, 0]);
    const a = evalLottieProp(ks.a, frame, [0, 0]);
    const s = evalLottieProp(ks.s, frame, [100, 100]);
    const r = evalLottieProp(ks.r, frame, 0);
    const o = evalLottieProp(ks.o, frame, 100);
    const rot = Number(Array.isArray(r) ? r[0] : r) || 0;
    const opVal = Math.max(0, Math.min(1, (Number(Array.isArray(o) ? o[0] : o) || 100) / 100));
    ctx.globalAlpha *= opVal;
    ctx.translate(Number(p[0]) || 0, Number(p[1]) || 0);
    ctx.rotate((rot * Math.PI) / 180);
    ctx.scale((Number(s[0]) || 100) / 100, (Number(s[1]) || 100) / 100);
    ctx.translate(-(Number(a[0]) || 0), -(Number(a[1]) || 0));

    if (layer.ty === 1 && layer.sc) {
      ctx.fillStyle = String(layer.sc);
      ctx.fillRect(0, 0, Number(layer.sw) || dw, Number(layer.sh) || dh);
    } else if (layer.ty === 4 && Array.isArray(layer.shapes)) {
      renderShapeItems(ctx, layer.shapes, frame, accentColor);
    }
    ctx.restore();
  }
  ctx.restore();
  return true;
}

/**
 * Extract the first Lottie animation JSON from a `.lottie` (ZIP) ArrayBuffer or raw JSON bytes.
 */
export async function parseLottieArrayBuffer(buf: ArrayBuffer): Promise<any | null> {
  const bytes = new Uint8Array(buf);
  // Plain JSON
  if (bytes.length > 0 && (bytes[0] === 0x7b || bytes[0] === 0x20 || bytes[0] === 0x0a || bytes[0] === 0x0d || bytes[0] === 0xef)) {
    try {
      const text = new TextDecoder('utf-8').decode(bytes).replace(/^\uFEFF/, '');
      const parsed = JSON.parse(text);
      if (isValidLottieJsonObject(parsed).valid) return parsed;
    } catch {
      // fall through to ZIP scan
    }
  }
  // ZIP (.lottie) Local File Header parser (PK\x03\x04)
  if (bytes.length > 30 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
    const view = new DataView(buf);
    let offset = 0;
    while (offset + 30 < bytes.length) {
      if (view.getUint32(offset, true) !== 0x04034b50) break;
      const compression = view.getUint16(offset + 8, true);
      const compSize = view.getUint32(offset + 18, true);
      const nameLen = view.getUint16(offset + 26, true);
      const extraLen = view.getUint16(offset + 28, true);
      const nameBytes = bytes.subarray(offset + 30, offset + 30 + nameLen);
      const name = new TextDecoder('utf-8').decode(nameBytes);
      const dataStart = offset + 30 + nameLen + extraLen;
      const dataEnd = dataStart + compSize;
      if (dataEnd > bytes.length || compSize === 0) break;
      if (/animations\/.*\.json$/i.test(name) || (/\.json$/i.test(name) && !/manifest\.json$/i.test(name))) {
        try {
          let jsonText = '';
          const slice = bytes.subarray(dataStart, dataEnd);
          if (compression === 0) {
            jsonText = new TextDecoder('utf-8').decode(slice);
          } else if (compression === 8 && typeof DecompressionStream !== 'undefined') {
            const ds = new DecompressionStream('deflate-raw');
            const writer = ds.writable.getWriter();
            writer.write(slice);
            writer.close();
            const outBuf = await new Response(ds.readable).arrayBuffer();
            jsonText = new TextDecoder('utf-8').decode(outBuf);
          }
          if (jsonText) {
            const parsed = JSON.parse(jsonText);
            if (isValidLottieJsonObject(parsed).valid) return parsed;
          }
        } catch {
          // continue checking next entry
        }
      }
      offset = dataEnd;
    }
  }
  return null;
}
