import { existsSync } from 'node:fs';
import { createApp } from './app';

/* Em produção as variáveis vêm do ambiente do Render; localmente, do .env. */
if (typeof process.loadEnvFile === 'function') {
  const envPath = '.env';
  if (existsSync(envPath)) {
    try {
      process.loadEnvFile(envPath);
    } catch {
      console.warn('[meu-cartao-sus] não foi possível ler o .env');
    }
  }
}

const port = Number(process.env.PORT ?? 3001);
const host = process.env.HOST ?? '0.0.0.0';

createApp().listen(port, host, () => {
  console.log(`[meu-cartao-sus] servidor em http://${host}:${port}`);
});
