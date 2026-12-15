/** Layout editável do cartão oficial. Posições em % do cartão (x na largura,
 *  y na altura) e tamanhos em cqw (1% da largura do cartão). */
export interface OfficialLayout {
  stripColor: string;
  stripInk: string;
  stripFrontText: string;
  stripBackText: string;
  stripFrontSize: number;
  stripBackSize: number;

  frontLogoX: number;
  frontLogoY: number;
  frontLogoScale: number;
  frontLogoColor: string;
  frontLogoSub: boolean;

  frontTitleText: string;
  frontTitleX: number;
  frontTitleY: number;
  frontTitleSize: number;
  frontTitleColor: string;

  backLogoX: number;
  backLogoY: number;
  backLogoScale: number;
  backLogoColor: string;

  boxX: number;
  boxY: number;
  boxW: number;
  boxH: number;
  boxBg: string;
  boxOpacity: number;
  dataColor: string;
  dataSize: number;
  showBarcode: boolean;

  badgeText: string;
  badgeX: number;
  badgeY: number;
  badgeSize: number;
  badgeColor: string;

  legalX: number;
  legalY: number;
  legalW: number;
  legalSize: number;
  legalColor: string;
  legalLines: [string, string, string];

  bgZoom: number;
  radius: number;
}

/** Medidas tiradas dos cartões de exemplo (2480×690, cartão 967×616). */
export const DEFAULT_LAYOUT: OfficialLayout = {
  stripColor: '#fdd200',
  stripInk: '#008000',
  stripFrontText: 'Cartão do Usuário',
  stripBackText: 'Sistema Único de Saúde',
  stripFrontSize: 2.45,
  stripBackSize: 3.55,

  frontLogoX: 10.8,
  frontLogoY: 11.4,
  frontLogoScale: 1,
  frontLogoColor: '#005baa',
  frontLogoSub: true,

  frontTitleText: 'Cartão Nacional de Saúde',
  frontTitleX: 10.8,
  frontTitleY: 35.4,
  frontTitleSize: 3.95,
  frontTitleColor: '#005baa',

  backLogoX: 76.5,
  backLogoY: 82.5,
  backLogoScale: 1,
  backLogoColor: '#005baa',

  boxX: 18.8,
  boxY: 16.2,
  boxW: 62.4,
  boxH: 51.3,
  boxBg: '#ffffff',
  boxOpacity: 1,
  dataColor: '#111827',
  dataSize: 3,
  showBarcode: true,

  badgeText: 'Disque Saúde 136',
  badgeX: 19.1,
  badgeY: 72.9,
  badgeSize: 1.9,
  badgeColor: '#111827',

  legalX: 19.1,
  legalY: 82.3,
  legalW: 61.8,
  legalSize: 1.38,
  legalColor: '#111827',
  legalLines: [
    'Este cartão é de uso pessoal e intransferível',
    'Em caso de roubo ou perda, comunicar ao Disque Saúde',
    'Válido em todo o território nacional',
  ],

  bgZoom: 100,
  radius: 18,
};

export type DragKey = 'frontLogo' | 'frontTitle' | 'box' | 'badge' | 'legal' | 'backLogo';

/** par de campos x/y que cada elemento arrastável controla */
export const DRAG_FIELDS: Record<DragKey, [keyof OfficialLayout, keyof OfficialLayout]> = {
  frontLogo: ['frontLogoX', 'frontLogoY'],
  frontTitle: ['frontTitleX', 'frontTitleY'],
  box: ['boxX', 'boxY'],
  badge: ['badgeX', 'badgeY'],
  legal: ['legalX', 'legalY'],
  backLogo: ['backLogoX', 'backLogoY'],
};

export function hexToRgba(hex: string, alpha: number): string {
  const value = hex.replace('#', '');
  const full =
    value.length === 3
      ? value
          .split('')
          .map((c) => c + c)
          .join('')
      : value;
  const num = Number.parseInt(full, 16);
  if (Number.isNaN(num)) return `rgba(255, 255, 255, ${alpha})`;
  const r = (num >> 16) & 255;
  const g = (num >> 8) & 255;
  const b = num & 255;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** junta o que veio do armazenamento com os padrões, sem aceitar lixo */
export function normalizeLayout(raw: Partial<OfficialLayout> | null | undefined): OfficialLayout {
  const merged = { ...DEFAULT_LAYOUT, ...(raw ?? {}) };
  const num = (value: unknown, fallback: number) =>
    typeof value === 'number' && Number.isFinite(value) ? value : fallback;
  const text = (value: unknown, fallback: string) =>
    typeof value === 'string' && value.trim() ? value : fallback;

  const lines = Array.isArray(merged.legalLines) ? merged.legalLines : [];
  return {
    ...merged,
    stripFrontSize: num(merged.stripFrontSize, DEFAULT_LAYOUT.stripFrontSize),
    stripBackSize: num(merged.stripBackSize, DEFAULT_LAYOUT.stripBackSize),
    frontLogoX: num(merged.frontLogoX, DEFAULT_LAYOUT.frontLogoX),
    frontLogoY: num(merged.frontLogoY, DEFAULT_LAYOUT.frontLogoY),
    frontLogoScale: num(merged.frontLogoScale, DEFAULT_LAYOUT.frontLogoScale),
    frontTitleX: num(merged.frontTitleX, DEFAULT_LAYOUT.frontTitleX),
    frontTitleY: num(merged.frontTitleY, DEFAULT_LAYOUT.frontTitleY),
    frontTitleSize: num(merged.frontTitleSize, DEFAULT_LAYOUT.frontTitleSize),
    backLogoX: num(merged.backLogoX, DEFAULT_LAYOUT.backLogoX),
    backLogoY: num(merged.backLogoY, DEFAULT_LAYOUT.backLogoY),
    backLogoScale: num(merged.backLogoScale, DEFAULT_LAYOUT.backLogoScale),
    boxX: num(merged.boxX, DEFAULT_LAYOUT.boxX),
    boxY: num(merged.boxY, DEFAULT_LAYOUT.boxY),
    boxW: num(merged.boxW, DEFAULT_LAYOUT.boxW),
    boxH: num(merged.boxH, DEFAULT_LAYOUT.boxH),
    boxOpacity: num(merged.boxOpacity, DEFAULT_LAYOUT.boxOpacity),
    dataSize: num(merged.dataSize, DEFAULT_LAYOUT.dataSize),
    badgeX: num(merged.badgeX, DEFAULT_LAYOUT.badgeX),
    badgeY: num(merged.badgeY, DEFAULT_LAYOUT.badgeY),
    badgeSize: num(merged.badgeSize, DEFAULT_LAYOUT.badgeSize),
    legalX: num(merged.legalX, DEFAULT_LAYOUT.legalX),
    legalY: num(merged.legalY, DEFAULT_LAYOUT.legalY),
    legalW: num(merged.legalW, DEFAULT_LAYOUT.legalW),
    legalSize: num(merged.legalSize, DEFAULT_LAYOUT.legalSize),
    bgZoom: num(merged.bgZoom, DEFAULT_LAYOUT.bgZoom),
    radius: num(merged.radius, DEFAULT_LAYOUT.radius),
    stripFrontText: text(merged.stripFrontText, DEFAULT_LAYOUT.stripFrontText),
    stripBackText: text(merged.stripBackText, DEFAULT_LAYOUT.stripBackText),
    frontTitleText: text(merged.frontTitleText, DEFAULT_LAYOUT.frontTitleText),
    badgeText: text(merged.badgeText, DEFAULT_LAYOUT.badgeText),
    legalLines: [
      text(lines[0], DEFAULT_LAYOUT.legalLines[0]),
      text(lines[1], DEFAULT_LAYOUT.legalLines[1]),
      text(lines[2], DEFAULT_LAYOUT.legalLines[2]),
    ],
  };
}
