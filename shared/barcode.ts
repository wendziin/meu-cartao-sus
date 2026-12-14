/**
 * Codificador Interleaved 2 of 5 (ITF), o formato usado nos cartões de
 * identificação com 15/16 dígitos. Cada par de dígitos é intercalado:
 * o primeiro vira barras e o segundo, espaços.
 */

const DIGITS: Record<string, string> = {
  '0': '11221',
  '1': '21112',
  '2': '12112',
  '3': '22111',
  '4': '11212',
  '5': '21211',
  '6': '12211',
  '7': '11122',
  '8': '21121',
  '9': '12121',
};

const START = '1010';
const STOP = '11101';

/** Sequência de módulos: '1' = barra, '0' = espaço. */
export function itfModules(digits: string): string {
  const clean = digits.replace(/\D/g, '');
  if (!clean) return '';
  const value = clean.length % 2 === 0 ? clean : `0${clean}`;
  let out = START;
  for (let index = 0; index < value.length; index += 2) {
    const bars = DIGITS[value[index]];
    const spaces = DIGITS[value[index + 1]];
    for (let slot = 0; slot < 5; slot += 1) {
      out += '1'.repeat(Number(bars[slot])) + '0'.repeat(Number(spaces[slot]));
    }
  }
  return out + STOP;
}

export interface BarcodeBar {
  x: number;
  width: number;
}

export interface Barcode {
  bars: BarcodeBar[];
  /** largura total em módulos */
  modules: number;
}

export function itfBars(digits: string): Barcode {
  const modules = itfModules(digits);
  const bars: BarcodeBar[] = [];
  let index = 0;
  while (index < modules.length) {
    if (modules[index] === '1') {
      let width = 1;
      while (modules[index + width] === '1') width += 1;
      bars.push({ x: index, width });
      index += width;
    } else {
      index += 1;
    }
  }
  return { bars, modules: modules.length };
}
