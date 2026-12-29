// 从 woff2 里直接读出它真正带了哪些字
import { readFileSync } from 'node:fs';
import { brotliDecompressSync } from 'node:zlib';
const KNOWN = 63;
export function glyphs(file) {
  const b = readFileSync(file); let p = 48;
  if (b.toString('latin1', 0, 4) !== 'wOF2') throw new Error('不是 woff2：' + file);
  const n = b.readUInt16BE(12), size = b.readUInt32BE(20), big = () => { let v = 0, c; do { c = b[p++]; v = v * 128 + (c & 127); } while (c & 128); return v; };
  let off = 0, at = -1;
  for (let i = 0; i < n; i++) {
    const f = b[p++], id = f & 63, ver = f >> 6; let tag = id;
    if (id === KNOWN) { tag = b.toString('latin1', p, p + 4); p += 4; }
    const len = big(), changed = (id === 10 || id === 11) ? ver !== 3 : ver !== 0, real = changed ? big() : len;
    if (id === 0 || tag === 'cmap') at = off;
    off += real;
  }
  const d = brotliDecompressSync(b.subarray(p, p + size)), t = d.subarray(at), out = new Set();
  for (let i = 0; i < t.readUInt16BE(2); i++) {
    const s = t.subarray(t.readUInt32BE(8 + i * 8)), kind = s.readUInt16BE(0);
    if (kind === 12) for (let g = 0; g < s.readUInt32BE(12); g++) { const a = s.readUInt32BE(16 + g * 12), z = s.readUInt32BE(20 + g * 12); for (let c = a; c <= z; c++) out.add(String.fromCodePoint(c)); }
    if (kind === 4) {
      const seg = s.readUInt16BE(6) / 2, end = 14, st = end + seg * 2 + 2, del = st + seg * 2, ro = del + seg * 2;
      for (let g = 0; g < seg; g++) for (let c = s.readUInt16BE(st + g * 2), z = s.readUInt16BE(end + g * 2); c <= z && c < 0xffff; c++) {
        const r = s.readUInt16BE(ro + g * 2), id = r ? s.readUInt16BE(ro + g * 2 + r + (c - s.readUInt16BE(st + g * 2)) * 2) : (c + s.readUInt16BE(del + g * 2)) & 0xffff;
        if (id) out.add(String.fromCharCode(c));
      }
    }
  }
  return out;
}
