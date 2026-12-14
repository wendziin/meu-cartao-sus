const ENDPOINT = 'https://generativelanguage.googleapis.com/v1beta/models';

/** Modelos de geração de imagem do Gemini, do mais novo para o de compatibilidade. */
const MODELS = ['gemini-3.1-flash-image', 'gemini-nano-banana-2.1', 'gemini-2.5-flash-image'];

export class GeminiError extends Error {
  constructor(
    message: string,
    readonly status: number = 502,
  ) {
    super(message);
    this.name = 'GeminiError';
  }
}

interface GeminiResponse {
  candidates?: Array<{
    content?: { parts?: Array<{ inlineData?: { mimeType?: string; data?: string } }> };
    finishReason?: string;
  }>;
  promptFeedback?: { blockReason?: string };
  error?: { message?: string };
}

/** A chave vem do ambiente do servidor; nunca é enviada ao navegador. */
export function geminiApiKey(): string | undefined {
  return (
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.gemini_api_key?.trim() ||
    process.env.GOOGLE_API_KEY?.trim() ||
    undefined
  );
}

function buildPrompt(prompt: string): string {
  return [
    'Gere APENAS uma imagem de fundo decorativa, no formato horizontal, para imprimir atrás do texto de um cartão pequeno de 85,6 x 54 mm.',
    `Tema pedido: ${prompt.trim()}.`,
    'Regras: sem nenhum texto, letra, número, logotipo ou moldura escrita; composição com áreas mais lisas onde o texto ficará legível; cores harmoniosas; alta qualidade.',
  ].join(' ');
}

/** Chama a API do Gemini e devolve a imagem como data URL. */
export async function generateBackground(options: {
  apiKey: string;
  prompt: string;
  signal?: AbortSignal;
}): Promise<{ dataUrl: string; model: string }> {
  let modelMissing = false;

  for (const model of MODELS) {
    const res = await fetch(`${ENDPOINT}/${model}:generateContent`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': options.apiKey },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: buildPrompt(options.prompt) }] }],
        generationConfig: {
          responseModalities: ['IMAGE'],
          imageConfig: { aspectRatio: '16:9' },
        },
      }),
      signal: options.signal,
    });

    if (!res.ok) {
      const body = (await res.json().catch(() => ({}))) as GeminiResponse;
      const message = body.error?.message ?? '';

      if (res.status === 400 || res.status === 404) {
        if (!message || /not found|not supported|does not exist|unavailable/i.test(message)) {
          modelMissing = true;
          continue;
        }
        if (/API key not valid|API_KEY_INVALID/i.test(message)) {
          throw new GeminiError('A chave do Gemini no servidor é inválida.', 500);
        }
      }
      if (res.status === 401 || res.status === 403) {
        throw new GeminiError('O Google recusou a chave do Gemini configurada no servidor.', 500);
      }
      if (res.status === 429) {
        throw new GeminiError(
          /limit: 0/.test(message)
            ? 'Sua chave do Gemini não tem cota para gerar imagens (limite 0 no plano gratuito). Ative o faturamento no Google AI Studio ou use outra chave.'
            : 'Limite de uso do Gemini atingido. Tente de novo em alguns minutos.',
          429,
        );
      }
      throw new GeminiError(message || `O Google respondeu ${res.status}.`, 502);
    }

    const body = (await res.json()) as GeminiResponse;
    if (body.promptFeedback?.blockReason) {
      throw new GeminiError('O pedido foi bloqueado pelos filtros do Google. Tente outro tema.', 422);
    }

    const inline = body.candidates?.[0]?.content?.parts?.find((part) => part.inlineData?.data)
      ?.inlineData;
    if (inline?.data) {
      return {
        dataUrl: `data:${inline.mimeType ?? 'image/png'};base64,${inline.data}`,
        model,
      };
    }

    const reason = body.candidates?.[0]?.finishReason;
    if (reason === 'SAFETY' || reason === 'PROHIBITED_CONTENT') {
      throw new GeminiError('O Google bloqueou essa imagem. Tente descrever outro tema.', 422);
    }
    modelMissing = true;
  }

  throw new GeminiError(
    modelMissing
      ? 'Nenhum modelo de imagem respondeu. A chave pode não ter acesso à geração de imagens.'
      : 'O Google não devolveu nenhuma imagem. Tente outro pedido.',
  );
}
