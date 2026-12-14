import express, { type Request, type Response, type NextFunction } from 'express';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';
import { validateCard, validateCns } from '../shared/validators';

const here = path.dirname(fileURLToPath(import.meta.url));
const clientDist = path.resolve(here, '..', 'dist');

export interface AppOptions {
  serveStatic?: boolean;
}

const cardSchema = z.object({
  fullName: z.string().max(160).optional(),
  motherName: z.string().max(160).optional(),
  birthDate: z.string().max(20).optional(),
  sex: z.string().max(20).optional(),
  cpf: z.string().max(20).optional(),
  cns: z.string().max(25).optional(),
  city: z.string().max(120).optional(),
  state: z.string().max(4).optional(),
});

/** Rate limit simples em memória: 60 requisições por minuto por IP na API. */
function rateLimit(max = 60, windowMs = 60_000) {
  const hits = new Map<string, number[]>();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip ?? 'unknown';
    const now = Date.now();
    const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);
    recent.push(now);
    hits.set(key, recent);
    if (hits.size > 5_000) hits.clear();
    if (recent.length > max) {
      res.status(429).json({ ok: false, error: 'Muitas requisições. Tente novamente em instantes.' });
      return;
    }
    next();
  };
}

const securityHeaders = (_req: Request, res: Response, next: NextFunction) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader(
    'Content-Security-Policy',
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "manifest-src 'self'",
      "worker-src 'self'",
      "frame-ancestors 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join('; '),
  );
  next();
};

export function createApp(options: AppOptions = {}) {
  const app = express();
  const serveStatic = options.serveStatic ?? existsSync(path.join(clientDist, 'index.html'));

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(securityHeaders);
  app.use(express.json({ limit: '16kb' }));
  app.use('/api', rateLimit());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'meu-cartao-sus', version: '1.0.0', uptime: Math.round(process.uptime()) });
  });

  app.post('/api/validate', (req, res) => {
    const parsed = cardSchema.safeParse(req.body ?? {});
    if (!parsed.success) {
      res.status(400).json({
        ok: false,
        error: 'Corpo da requisição inválido.',
        issues: parsed.error.issues.map((issue) => ({ field: issue.path.join('.'), message: issue.message })),
      });
      return;
    }

    const result = validateCard(parsed.data);
    if (!result.valid) {
      res.status(422).json({ ok: false, errors: result.errors, card: result.card });
      return;
    }

    const cns = validateCns(result.card.cns);
    res.json({
      ok: true,
      card: result.card,
      cns: { type: cns.type, formatted: result.card.cns.replace(/(\d{3})(\d{4})(\d{4})(\d{4})/, '$1 $2 $3 $4') },
    });
  });

  app.use('/api', (_req, res) => {
    res.status(404).json({ ok: false, error: 'Rota de API não encontrada.' });
  });

  if (serveStatic) {
    app.use(
      express.static(clientDist, {
        index: false,
        maxAge: '1y',
        immutable: true,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('sw.js') || filePath.endsWith('manifest.webmanifest')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      }),
    );

    app.use((req, res, next) => {
      if (req.method !== 'GET' && req.method !== 'HEAD') return next();
      const lastSegment = req.path.split('/').pop() ?? '';
      if (lastSegment.includes('.')) {
        res.status(404).type('text/plain').send('Arquivo não encontrado.');
        return;
      }
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(clientDist, 'index.html'));
    });
  }

  app.use((err: Error & { status?: number }, _req: Request, res: Response, _next: NextFunction) => {
    const status = err.status === 400 ? 400 : 500;
    if (status === 400) {
      res.status(400).json({ ok: false, error: 'JSON inválido.' });
      return;
    }
    console.error('[api] erro inesperado:', err);
    res.status(500).json({ ok: false, error: 'Erro interno.' });
  });

  return app;
}
