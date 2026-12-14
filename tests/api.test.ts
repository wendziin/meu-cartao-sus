import type { Server } from 'node:http';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../server/app';

let server: Server;
let baseUrl: string;

const validCard = {
  fullName: 'Maria da Silva',
  motherName: 'Joana da Silva',
  birthDate: '1990-05-10',
  sex: 'Feminino',
  cpf: '11144477735',
  cns: '898000000043208',
  city: 'São Paulo',
  state: 'SP',
};

beforeAll(async () => {
  const app = createApp({ serveStatic: false });
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => resolve());
  });
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('sem porta');
  baseUrl = `http://127.0.0.1:${address.port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve, reject) => server.close((err) => (err ? reject(err) : resolve())));
});

const post = (body: unknown) =>
  fetch(`${baseUrl}/api/validate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

describe('GET /api/health', () => {
  it('responde ok com headers de segurança', async () => {
    const res = await fetch(`${baseUrl}/api/health`);
    expect(res.status).toBe(200);
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.get('content-security-policy')).toContain("default-src 'self'");
    const body = (await res.json()) as { ok: boolean; service: string };
    expect(body.ok).toBe(true);
    expect(body.service).toBe('meu-cartao-sus');
  });
});

describe('POST /api/validate', () => {
  it('valida um cartão completo e devolve o tipo de CNS', async () => {
    const res = await post(validCard);
    expect(res.status).toBe(200);
    const body = (await res.json()) as {
      ok: boolean;
      card: { cpf: string; cns: string };
      cns: { type: string; formatted: string };
    };
    expect(body.ok).toBe(true);
    expect(body.cns.type).toBe('provisorio');
    expect(body.cns.formatted).toBe('898 0000 0004 3208');
    expect(body.card.cpf).toBe('11144477735');
  });

  it('responde 422 com os erros por campo', async () => {
    const res = await post({ ...validCard, cpf: '11144477736', cns: '123', state: 'ZZ' });
    expect(res.status).toBe(422);
    const body = (await res.json()) as { ok: boolean; errors: Record<string, string> };
    expect(body.ok).toBe(false);
    expect(body.errors.cpf).toContain('CPF');
    expect(body.errors.cns).toBeTruthy();
    expect(body.errors.state).toBeTruthy();
  });

  it('rejeita JSON malformado com 400', async () => {
    const res = await post('{ isso não é json');
    expect(res.status).toBe(400);
  });

  it('rejeita tipos inesperados com 400', async () => {
    const res = await post({ ...validCard, fullName: 42 });
    expect(res.status).toBe(400);
  });

  it('retorna 404 JSON para rota de API desconhecida', async () => {
    const res = await fetch(`${baseUrl}/api/inexistente`);
    expect(res.status).toBe(404);
    const body = (await res.json()) as { ok: boolean };
    expect(body.ok).toBe(false);
  });
});
