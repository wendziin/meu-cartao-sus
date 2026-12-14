export const PROMPT_EXAMPLES = [
  'Flores cor-de-rosa em aquarela, pétalas suaves, fundo claro',
  'Amanhecer no mar, ondas calmas em tons de azul e dourado',
  'Abstrato minimalista em verde e creme, formas orgânicas suaves',
];

export class GeminiError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeminiError';
  }
}

/**
 * Pede o fundo ao nosso servidor, que conversa com o Gemini usando a chave
 * guardada no ambiente. A chave nunca chega ao navegador.
 */
export async function generateBackground(options: {
  prompt: string;
  signal?: AbortSignal;
}): Promise<string> {
  let res: Response;
  try {
    res = await fetch('/api/background', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: options.prompt }),
      signal: options.signal,
    });
  } catch (error) {
    if ((error as Error).name === 'AbortError') throw error;
    throw new GeminiError('Sem conexão com o servidor. Tente de novo.');
  }

  const data = (await res.json().catch(() => ({}))) as { ok?: boolean; image?: string; error?: string };
  if (!res.ok || !data.ok || !data.image) {
    throw new GeminiError(
      data.error ??
        (res.status === 503
          ? 'A geração por IA ainda não está configurada neste servidor.'
          : 'Não foi possível gerar a imagem agora.'),
    );
  }
  return data.image;
}
