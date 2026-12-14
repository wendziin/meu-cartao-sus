/**
 * Gera os ícones PNG do PWA sem dependências externas (encoder PNG + SDF próprio).
 * Uso: npm run icons
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { deflateSync } from 'node:zlib';

const OUT_DIR = path.resolve(import.meta.dirname, '..', 'public', 'icons');

const crcTable = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = crcTable[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const typeBuf = Buffer.from(type, 'latin1');
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])));
  return Buffer.concat([length, typeBuf, data, crc]);
}

function encodePng(width, height, rgba) {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0; // filtro "none"
    rgba.copy(raw, y * stride + 1, y * width * 4, (y + 1) * width * 4);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const clamp01 = (value) => Math.min(1, Math.max(0, value));
const smoothstep = (a, b, x) => {
  const t = clamp01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function sdRoundedRect(px, py, hw, hh, r) {
  const qx = Math.abs(px) - (hw - r);
  const qy = Math.abs(py) - (hh - r);
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

const hex = (value) => [
  parseInt(value.slice(1, 3), 16),
  parseInt(value.slice(3, 5), 16),
  parseInt(value.slice(5, 7), 16),
];

const C1 = hex('#0b4bb3');
const C2 = hex('#0aa6a6');
const mix = (a, b, t) => a.map((channel, i) => channel + (b[i] - channel) * t);

function render(size, crossScale) {
  const buffer = Buffer.alloc(size * size * 4);
  const aa = 1.4 / size; // espessura do antialiasing em unidades normalizadas

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = ((x + 0.5) / size) * 2 - 1;
      const py = ((y + 0.5) / size) * 2 - 1;

      // fundo: gradiente diagonal + brilho suave
      const t = clamp01((px + py + 2) / 4);
      let rgb = mix(C1, C2, t);
      const glow = Math.max(0, 1 - Math.hypot(px + 0.55, py + 0.55) / 1.15);
      rgb = mix(rgb, [255, 255, 255], glow * 0.16);
      const vignette = Math.max(0, Math.hypot(px - 0.6, py - 0.7) - 0.4);
      rgb = mix(rgb, [2, 10, 24], Math.min(0.35, vignette * 0.3));

      // cruz médica com cantos arredondados
      const s = crossScale;
      const vertical = sdRoundedRect(px, py, 0.132 * s, 0.42 * s, 0.07 * s);
      const horizontal = sdRoundedRect(px, py, 0.42 * s, 0.132 * s, 0.07 * s);
      const cross = Math.min(vertical, horizontal);
      const crossAlpha = 1 - smoothstep(-aa, aa, cross);

      // halo atrás da cruz
      const halo = Math.max(0, 1 - Math.hypot(px, py) / (0.56 * s + 0.06));
      rgb = mix(rgb, [255, 255, 255], halo * 0.12);

      rgb = mix(rgb, [255, 255, 255], crossAlpha);

      const offset = (y * size + x) * 4;
      buffer[offset] = Math.round(rgb[0]);
      buffer[offset + 1] = Math.round(rgb[1]);
      buffer[offset + 2] = Math.round(rgb[2]);
      buffer[offset + 3] = 255;
    }
  }

  return encodePng(size, size, buffer);
}

mkdirSync(OUT_DIR, { recursive: true });

const targets = [
  { file: 'icon-192.png', size: 192, scale: 0.44 },
  { file: 'icon-512.png', size: 512, scale: 0.44 },
  { file: 'icon-maskable-512.png', size: 512, scale: 0.33 },
];

for (const { file, size, scale } of targets) {
  const png = render(size, scale);
  writeFileSync(path.join(OUT_DIR, file), png);
  console.log(`gerado ${file} (${size}x${size}, ${png.length} bytes)`);
}
