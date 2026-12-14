export type ThemeId = 'oficial' | 'oceano' | 'aurora' | 'meianoite' | 'personalizado';

export type CardFace = 'frente' | 'verso';

/** cor da faixa e do logo quando nenhuma imagem define a paleta */
export const OFFICIAL_ACCENT = '#e0236f';
export const OFFICIAL_INK = '#2b3346';

export interface CardTheme {
  id: ThemeId;
  label: string;
  description: string;
  swatch: string;
}

export const THEMES: CardTheme[] = [
  {
    id: 'oficial',
    label: 'Cartão SUS',
    description: 'Frente e verso, estilo cartão',
    swatch: 'linear-gradient(135deg, #ffd9e8 0%, #e0236f 55%, #ffb3d1 100%)',
  },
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
  {
    id: 'personalizado',
    label: 'Sua imagem',
    description: 'Cores tiradas da foto',
    swatch: 'linear-gradient(135deg, #cbd5e1 0%, #7c8ba1 55%, #1f2937 100%)',
  },
];

export const DEFAULT_THEME: ThemeId = 'oficial';
