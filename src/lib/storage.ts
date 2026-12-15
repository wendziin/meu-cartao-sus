import { EMPTY_CARD, type CardData } from '../../shared/validators';
import { DEFAULT_FONT, type FontId } from './fonts';
import { DEFAULT_LAYOUT, normalizeLayout, type OfficialLayout } from './layout';
import { DEFAULT_THEME, type CardFace, type ThemeId } from './themes';

const KEY = 'meu-cartao-sus:v1';
const PHOTO_KEY = 'meu-cartao-sus:photo:v1';

export const DEFAULT_VEIL = 0.32;

export interface SavedState {
  card: CardData;
  theme: ThemeId;
  /** false = o usuário nunca escolheu tema, então vale o padrão novo */
  themeChosen: boolean;
  /** face visível no tema Cartão SUS */
  face: CardFace;
  /** opacidade da camada de véu sobre a imagem escolhida (0–0.85) */
  veil: number;
  font: FontId;
  /** cor escolhida para textos do tema "Sua imagem"; null = automática */
  ink: string | null;
  /** posições, tamanhos, cores e textos editáveis do cartão oficial */
  layout: OfficialLayout;
}

export function loadState(): SavedState {
  const fallback: SavedState = {
    card: EMPTY_CARD,
    theme: DEFAULT_THEME,
    themeChosen: false,
    face: 'frente',
    veil: DEFAULT_VEIL,
    font: DEFAULT_FONT,
    ink: null,
    layout: DEFAULT_LAYOUT,
  };
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    const veil = typeof parsed.veil === 'number' ? Math.min(0.85, Math.max(0, parsed.veil)) : DEFAULT_VEIL;
    const themeChosen = parsed.themeChosen === true;
    return {
      card: { ...EMPTY_CARD, ...(parsed.card ?? {}) },
      theme: themeChosen ? ((parsed.theme as ThemeId) ?? DEFAULT_THEME) : DEFAULT_THEME,
      themeChosen,
      face: parsed.face === 'verso' ? 'verso' : 'frente',
      veil,
      font: (parsed.font as FontId) ?? DEFAULT_FONT,
      ink: typeof parsed.ink === 'string' ? parsed.ink : null,
      layout: normalizeLayout(parsed.layout),
    };
  } catch {
    return fallback;
  }
}

export function saveState(state: SavedState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* armazenamento cheio ou bloqueado: o app continua funcionando */
  }
}

export function clearState(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/* A imagem fica em outra chave: se ela for grande demais para o
   armazenamento, o resto dos dados continua salvo. */
export function loadPhoto(): string | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    return localStorage.getItem(PHOTO_KEY);
  } catch {
    return null;
  }
}

export function savePhoto(photo: string): boolean {
  try {
    localStorage.setItem(PHOTO_KEY, photo);
    return true;
  } catch {
    return false;
  }
}

export function clearPhoto(): void {
  try {
    localStorage.removeItem(PHOTO_KEY);
  } catch {
    /* ignore */
  }
}

