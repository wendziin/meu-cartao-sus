import { describe, expect, it } from 'vitest';
import {
  formatCns,
  isValidBirthDate,
  isValidCpf,
  isValidCns,
  validateCard,
  validateCns,
} from '../shared/validators';

describe('CNS (15 dígitos, módulo 11)', () => {
  it.each([
    '200000000010009', // definitivo, exemplo ANS
    '700000000000005', // provisório
    '702513489120015', // provisório
    '898000000043208', // provisório
    '100000000060018', // definitivo com DV calculado sobre soma +2 (sufixo 001)
  ])('aceita %s', (cns) => {
    expect(isValidCns(cns)).toBe(true);
  });

  it('identifica o tipo do cartão', () => {
    expect(validateCns('200000000010009').type).toBe('definitivo');
    expect(validateCns('702513489120015').type).toBe('provisorio');
  });

  it.each([
    '200000000010008',
    '898000000043209',
    '8980000000432089', // 16 dígitos
    '123456789012345',
    '000000000000000',
    '500000000000000',
    'abc',
  ])('rejeita %s', (cns) => {
    expect(isValidCns(cns)).toBe(false);
  });

  it('formata no padrão 3-4-4-4', () => {
    expect(formatCns('898000000043208')).toBe('898 0000 0004 3208');
  });
});

describe('CPF', () => {
  it('aceita CPF válido', () => {
    expect(isValidCpf('11144477735')).toBe(true);
    expect(isValidCpf('111.444.777-35')).toBe(true);
  });

  it.each(['11144477736', '11111111111', '123', ''])('rejeita %s', (cpf) => {
    expect(isValidCpf(cpf)).toBe(false);
  });
});

describe('datas', () => {
  const today = new Date('2026-12-14T12:00:00Z');
  it('aceita datas reais no passado', () => {
    expect(isValidBirthDate('1990-05-10', today)).toBe(true);
    expect(isValidBirthDate('2023-02-28', today)).toBe(true);
  });
  it.each(['2027-01-01', '2023-02-29', '1990-13-01', '1990-00-10', '', '10/05/1990'])('rejeita %s', (date) => {
    expect(isValidBirthDate(date, today)).toBe(false);
  });
});

describe('validateCard', () => {
  it('normaliza e aceita um cartão completo', () => {
    const result = validateCard({
      fullName: '  Maria   da Silva  ',
      motherName: 'Joana da Silva',
      birthDate: '1990-05-10',
      sex: 'Feminino',
      cpf: '111.444.777-35',
      cns: '898 0000 0004 3208',
      city: 'São Paulo',
      state: 'sp',
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.card.fullName).toBe('Maria da Silva');
    expect(result.card.cpf).toBe('11144477735');
    expect(result.card.cns).toBe('898000000043208');
    expect(result.card.state).toBe('SP');
  });

  it('aponta todos os campos inválidos', () => {
    const result = validateCard({});
    expect(result.valid).toBe(false);
    expect(Object.keys(result.errors).sort()).toEqual(
      ['birthDate', 'city', 'cns', 'cpf', 'fullName', 'motherName', 'sex', 'state'].sort(),
    );
  });
});
