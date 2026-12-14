import { EMPTY_CARD, type CardData } from '../../shared/validators';
import { DEFAULT_THEME, type ThemeId } from './themes';

const KEY = 'meu-cartao-sus:v1';

export interface SavedState {
  card: CardData;
  theme: ThemeId;
}

export function loadState(): SavedState {
  const fallback: SavedState = { card: EMPTY_CARD, theme: DEFAULT_THEME };
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SavedState>;
    return {
      card: { ...EMPTY_CARD, ...(parsed.card ?? {}) },
      theme: (parsed.theme as ThemeId) ?? DEFAULT_THEME,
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
