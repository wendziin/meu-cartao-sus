import { describe, expect, it } from 'vitest';
import { itfBars, itfModules } from '../shared/barcode';

describe('código de barras ITF', () => {
  it('devolve vazio sem dígitos', () => {
    expect(itfModules('')).toBe('');
    expect(itfBars('').bars).toHaveLength(0);
    expect(itfBars('...').modules).toBe(0);
  });

  it('codifica o par 00 com início e fim corretos', () => {
    // 1010 (início) + barras/espaços de 0 intercalados + 11101 (fim)
    expect(itfModules('00')).toBe('10101010110011001011101');
  });

  it('completa com zero à esquerda quando a quantidade de dígitos é ímpar', () => {
    expect(itfModules('123')).toBe(itfModules('0123'));
  });

  it('usa 121 módulos para os 15 dígitos do CNS', () => {
    const barcode = itfBars('898000000043208');
    expect(barcode.modules).toBe(121);
    expect(barcode.bars.length).toBeGreaterThan(40);
    expect(barcode.bars[0]).toEqual({ x: 0, width: 1 });
  });

  it('termina com barra larga e barra fina', () => {
    const { bars, modules } = itfBars('898000000043208');
    const last = bars[bars.length - 1];
    const wide = bars[bars.length - 2];
    expect(wide).toEqual({ x: modules - 5, width: 3 });
    expect(last).toEqual({ x: modules - 1, width: 1 });
  });

  it('ignora caracteres que não são dígitos', () => {
    expect(itfModules('898 000 000 043 208')).toBe(itfModules('898000000043208'));
  });
});
