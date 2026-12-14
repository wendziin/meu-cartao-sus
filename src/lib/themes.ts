export type ThemeId = 'oceano' | 'aurora' | 'meianoite';

export interface CardTheme {
  id: ThemeId;
  label: string;
  description: string;
  swatch: string;
}

export const THEMES: CardTheme[] = [
  {
    id: 'oceano',
    label: 'Oceano',
    description: 'Azul SUS clássico',
    swatch: 'linear-gradient(135deg, #0b4bb3 0%, #0a7ea4 55%, #14b8a6 100%)',
  },
  {
    id: 'aurora',
    label: 'Aurora',
    description: 'Verde-água e violeta',
    swatch: 'linear-gradient(135deg, #043b3a 0%, #0f766e 45%, #7c3aed 100%)',
  },
  {
    id: 'meianoite',
    label: 'Meia-noite',
    description: 'Grafite com dourado',
    swatch: 'linear-gradient(135deg, #101828 0%, #1f2937 55%, #a16207 100%)',
  },
];

export const DEFAULT_THEME: ThemeId = 'oceano';
