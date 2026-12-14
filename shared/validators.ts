/**
 * Regras de validação compartilhadas entre o cliente (feedback instantâneo)
 * e o servidor (API /api/validate).
 */

export interface CardData {
  fullName: string;
  motherName: string;
  birthDate: string; // ISO yyyy-mm-dd
  sex: '' | 'Feminino' | 'Masculino' | 'Outro';
  cpf: string; // apenas dígitos
  cns: string; // apenas dígitos
  city: string;
  state: string; // UF
}

export type CardField = keyof CardData;
export type ValidationErrors = Partial<Record<CardField, string>>;

export const EMPTY_CARD: CardData = {
  fullName: '',
  motherName: '',
  birthDate: '',
  sex: '',
  cpf: '',
  cns: '',
  city: '',
  state: '',
};

export const UFS = [
  'AC', 'AL', 'AP', 'AM', 'BA', 'CE', 'DF', 'ES', 'GO', 'MA', 'MT', 'MS', 'MG',
  'PA', 'PB', 'PR', 'PE', 'PI', 'RJ', 'RN', 'RS', 'RO', 'RR', 'SC', 'SP', 'SE', 'TO',
] as const;

export const onlyDigits = (value: string): string => value.replace(/\D+/g, '');

/** Formata CNS no padrão impresso do cartão: 3-4-4-4. */
export function formatCns(value: string): string {
  const digits = onlyDigits(value).slice(0, 15);
  return [digits.slice(0, 3), digits.slice(3, 7), digits.slice(7, 11), digits.slice(11, 15)]
    .filter(Boolean)
    .join(' ');
}

export function formatCpf(value: string): string {
  const d = onlyDigits(value).slice(0, 11);
  let out = d;
  if (d.length > 3) out = `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length > 6) out = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  if (d.length > 9) out = `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
  return out;
}

export function formatCnsDisplay(digits: string): string {
  return formatCns(digits);
}

export type CnsType = 'definitivo' | 'provisorio' | 'invalido';

export interface CnsResult {
  digits: string;
  valid: boolean;
  type: CnsType;
  reason?: string;
}

/**
 * Algoritmo oficial (ANS / SIB-XML, seção 4):
 * - definitivo (inicia em 1 ou 2): base = 11 primeiros dígitos, pesos 15..5,
 *   DV = 11 - (soma % 11); 10 vira sufixo "001" com a soma ajustada em +2.
 * - provisório (inicia em 7, 8 ou 9): soma dos 15 dígitos com pesos 15..1
 *   precisa ser múltipla de 11.
 */
export function validateCns(raw: string): CnsResult {
  const digits = onlyDigits(raw);
  if (digits.length !== 15) {
    return { digits, valid: false, type: 'invalido', reason: 'O CNS deve ter 15 dígitos.' };
  }
  if (digits === '000000000000000') {
    return { digits, valid: false, type: 'invalido', reason: 'Número vazio não é válido.' };
  }

  const first = digits[0];
  if (first === '1' || first === '2') {
    const base = digits.slice(0, 11);
    let sum = 0;
    for (let i = 0; i < 11; i++) sum += Number(base[i]) * (15 - i);
    let dv = 11 - (sum % 11);
    if (dv === 11) dv = 0;
    let suffix = '000';
    if (dv === 10) {
      sum += 2;
      dv = 11 - (sum % 11);
      if (dv === 11) dv = 0;
      suffix = '001';
    }
    const expected = `${base}${suffix}${dv}`;
    const valid = digits === expected;
    return {
      digits,
      valid,
      type: valid ? 'definitivo' : 'invalido',
      reason: valid ? undefined : 'Dígito verificador não confere (cartão definitivo).',
    };
  }

  if (first === '7' || first === '8' || first === '9') {
    let sum = 0;
    for (let i = 0; i < 15; i++) sum += Number(digits[i]) * (15 - i);
    const valid = sum % 11 === 0;
    return {
      digits,
      valid,
      type: valid ? 'provisorio' : 'invalido',
      reason: valid ? undefined : 'Soma de verificação não confere (cartão provisório).',
    };
  }

  return {
    digits,
    valid: false,
    type: 'invalido',
    reason: 'O CNS deve iniciar em 1, 2, 7, 8 ou 9.',
  };
}

export function isValidCns(raw: string): boolean {
  return validateCns(raw).valid;
}

export function isValidCpf(raw: string): boolean {
  const cpf = onlyDigits(raw);
  if (cpf.length !== 11 || /^(\d)\1{10}$/.test(cpf)) return false;

  const digit = (len: number): number => {
    let sum = 0;
    for (let i = 0; i < len; i++) sum += Number(cpf[i]) * (len + 1 - i);
    const rest = (sum * 10) % 11;
    return rest === 10 ? 0 : rest;
  };

  return digit(9) === Number(cpf[9]) && digit(10) === Number(cpf[10]);
}

export function formatCpfDisplay(digits: string): string {
  return formatCpf(digits);
}

export function formatBirthDate(iso: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return '';
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function isValidBirthDate(iso: string, today = new Date()): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return false;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return false;
  }
  if (date.getTime() > today.getTime()) return false;
  return true;
}

/** Normaliza os campos e devolve a lista de erros (vazia quando tudo confere). */
const SEX_VALUES = ['Feminino', 'Masculino', 'Outro'] as const;

function normalizeSex(value: string | undefined): CardData['sex'] {
  return (SEX_VALUES as readonly string[]).includes(value ?? '') ? (value as CardData['sex']) : '';
}

export function validateCard(input: Partial<Record<CardField, string>>): {
  valid: boolean;
  errors: ValidationErrors;
  card: CardData;
} {
  const card: CardData = {
    fullName: (input.fullName ?? '').trim().replace(/\s+/g, ' '),
    motherName: (input.motherName ?? '').trim().replace(/\s+/g, ' '),
    birthDate: (input.birthDate ?? '').trim(),
    sex: normalizeSex(input.sex),
    cpf: onlyDigits(input.cpf ?? ''),
    cns: onlyDigits(input.cns ?? ''),
    city: (input.city ?? '').trim().replace(/\s+/g, ' '),
    state: (input.state ?? '').trim().toUpperCase(),
  };

  const errors: ValidationErrors = {};

  if (card.fullName.length < 3) errors.fullName = 'Informe o nome completo (mínimo 3 caracteres).';
  if (!card.motherName) errors.motherName = 'Informe o nome da mãe.';
  if (!card.birthDate) errors.birthDate = 'Informe a data de nascimento.';
  else if (!isValidBirthDate(card.birthDate)) errors.birthDate = 'Data inválida ou no futuro.';
  if (!card.sex) errors.sex = 'Selecione o sexo.';

  if (!card.cpf) errors.cpf = 'Informe o CPF.';
  else if (!isValidCpf(card.cpf)) errors.cpf = 'CPF inválido.';

  if (!card.cns) errors.cns = 'Informe o número do CNS.';
  else {
    const cns = validateCns(card.cns);
    if (!cns.valid) errors.cns = cns.reason ?? 'CNS inválido.';
  }

  if (!card.city) errors.city = 'Informe o município.';
  if (!card.state) errors.state = 'Informe a UF.';
  else if (!(UFS as readonly string[]).includes(card.state)) errors.state = 'UF inválida.';

  return { valid: Object.keys(errors).length === 0, errors, card };
}
