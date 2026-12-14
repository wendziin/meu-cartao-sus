export interface ImagePalette {
  /** cor de destaque tirada da imagem */
  accent: string;
  /** mesma cor com transparência, para detalhes */
  soft: string;
  /** cor de texto que contrasta com a imagem */
  ink: string;
  /** "r, g, b" do véu que aproxima a foto da cor do texto */
  veilRgb: string;
}

export const FALLBACK_PALETTE: ImagePalette = {
  accent: '#64748b',
  soft: 'rgba(100, 116, 139, 0.28)',
  ink: '#f8fbff',
  veilRgb: '6, 10, 24',
};

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return [0, 0, l];
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h: number;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const hn = ((h % 360) + 360) % 360 / 360;
  if (s === 0) {
    const v = Math.round(l * 255);
    return [v, v, v];
  }
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const channel = (t: number) => {
    let tn = t;
    if (tn < 0) tn += 1;
    if (tn > 1) tn -= 1;
    if (tn < 1 / 6) return p + (q - p) * 6 * tn;
    if (tn < 1 / 2) return q;
    if (tn < 2 / 3) return p + (q - p) * (2 / 3 - tn) * 6;
    return p;
  };
  return [
    Math.round(channel(hn + 1 / 3) * 255),
    Math.round(channel(hn) * 255),
    Math.round(channel(hn - 1 / 3) * 255),
  ];
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('imagem inválida'));
    img.src = src;
  });
}

/**
 * Olha a imagem em miniatura, acha a família de cores mais presente (ponderada
 * por saturação) e escolhe um texto claro ou escuro conforme o brilho médio.
 */
export async function paletteFromImage(src: string): Promise<ImagePalette> {
  const img = await loadImage(src);
  const size = 64;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return FALLBACK_PALETTE;

  ctx.drawImage(img, 0, 0, size, size);
  const { data } = ctx.getImageData(0, 0, size, size);

  const bins = Array.from({ length: 24 }, () => ({ weight: 0, r: 0, g: 0, b: 0 }));
  let luminance = 0;
  let counted = 0;

  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 128) continue;
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    luminance += (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    counted += 1;

    const [h, s, l] = rgbToHsl(r, g, b);
    if (s < 0.16) continue;
    const weight = s * (1 - Math.abs(l - 0.5) * 1.4);
    if (weight <= 0) continue;
    const bin = bins[Math.min(23, Math.floor(h / 15))];
    bin.weight += weight;
    bin.r += r * weight;
    bin.g += g * weight;
    bin.b += b * weight;
  }

  const average = counted ? luminance / counted : 0.45;
  const dark = average < 0.5;
  const best = bins.reduce((a, b) => (b.weight > a.weight ? b : a));

  let accent: string;
  if (best.weight > 0) {
    const [h, s, l] = rgbToHsl(best.r / best.weight, best.g / best.weight, best.b / best.weight);
    const [r, g, b] = hslToRgb(h, clamp(s, 0.42, 0.9), dark ? 0.7 : 0.34);
    accent = `rgb(${r}, ${g}, ${b})`;
  } else {
    accent = dark ? '#c7d2e4' : '#334155';
  }

  return {
    accent,
    soft: `${accent.replace('rgb(', 'rgba(').replace(')', ', 0.28)')}`,
    ink: dark ? '#f8fbff' : '#171226',
    veilRgb: dark ? '6, 10, 24' : '255, 251, 246',
  };
}
