export type FontId = 'classica' | 'serifada' | 'manuscrita' | 'mono';

export interface CardFont {
  id: FontId;
  label: string;
  stack: string;
}

/** Pilhas de fontes do próprio aparelho: nada para baixar, funciona offline. */
export const FONTS: CardFont[] = [
  {
    id: 'classica',
    label: 'Clássica',
    stack: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', Roboto, Arial, sans-serif",
  },
  { id: 'serifada', label: 'Serifada', stack: "Georgia, 'Times New Roman', serif" },
  {
    id: 'manuscrita',
    label: 'Manuscrita',
    stack: "'Segoe Script', 'Brush Script MT', 'Lucida Handwriting', cursive",
  },
  {
    id: 'mono',
    label: 'Mono',
    stack: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace",
  },
];

export const DEFAULT_FONT: FontId = 'classica';

export function fontStack(id: FontId): string {
  return FONTS.find((font) => font.id === id)?.stack ?? FONTS[0].stack;
}
