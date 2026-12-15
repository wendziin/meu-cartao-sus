import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  EMPTY_CARD,
  UFS,
  formatCpf,
  onlyDigits,
  validateCard,
  type CardData,
} from '../shared/validators';
import { CardPreview } from './components/CardPreview';
import { Field } from './components/Field';
import { LayoutPanel } from './components/LayoutPanel';
import { GeminiError, PROMPT_EXAMPLES, generateBackground } from './lib/gemini';
import { downscaleDataUrl, downscaleImage } from './lib/image';
import {
  DEFAULT_VEIL,
  clearPhoto,
  clearState,
  loadPhoto,
  loadState,
  savePhoto,
  saveState,
} from './lib/storage';
import { DEFAULT_FONT, FONTS } from './lib/fonts';
import {
  DEFAULT_LAYOUT,
  DRAG_FIELDS,
  type DragKey,
  type OfficialLayout,
} from './lib/layout';
import { paletteFromImage, type ImagePalette } from './lib/palette';
import { DEFAULT_THEME, THEMES, type CardFace, type ThemeId } from './lib/themes';

interface InstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

type ServerCheckState = 'idle' | 'checking' | 'ok' | 'offline' | 'error';
interface ServerCheck {
  state: ServerCheckState;
  type?: string;
}

const today = new Date().toISOString().slice(0, 10);
const fieldIds: Record<keyof CardData, string> = {
  fullName: 'fullName',
  motherName: 'motherName',
  birthDate: 'birthDate',
  sex: 'sex',
  cpf: 'cpf',
  cns: 'cns',
  city: 'city',
  state: 'state',
};

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('imagem'));
    image.src = src;
  });
}

export function App() {
  const [saved, setSaved] = useState(() => loadState());
  const [touched, setTouched] = useState<Set<keyof CardData>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [serverCheck, setServerCheck] = useState<ServerCheck>({ state: 'idle' });
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const [photo, setPhoto] = useState<string | null>(() => loadPhoto());
  const [palette, setPalette] = useState<ImagePalette | null>(null);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiBusy, setAiBusy] = useState(false);
  const [aiMessage, setAiMessage] = useState('');
  const aiAbort = useRef<AbortController | null>(null);
  const cardRef = useRef<HTMLElement>(null);
  const frontRef = useRef<HTMLElement>(null);
  const backRef = useRef<HTMLElement>(null);

  const { card, theme, face, veil, font, ink, layout } = saved;
  const validation = useMemo(() => validateCard(card), [card]);
  const errorCount = Object.keys(validation.errors).length;
  const filledCount = (Object.keys(fieldIds) as (keyof CardData)[]).filter((key) =>
    String(card[key] ?? '').trim(),
  ).length;

  useEffect(() => {
    saveState(saved);
  }, [saved]);

  useEffect(() => {
    if (!photo) {
      setPalette(null);
      return;
    }
    let cancelled = false;
    paletteFromImage(photo)
      .then((result) => {
        if (!cancelled) setPalette(result);
      })
      .catch(() => {
        if (!cancelled) setPalette(null);
      });
    return () => {
      cancelled = true;
    };
  }, [photo]);

  useEffect(() => {
    const onPrompt = (event: Event) => {
      event.preventDefault();
      setInstallPrompt(event as InstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', onPrompt);
    return () => window.removeEventListener('beforeinstallprompt', onPrompt);
  }, []);

  useEffect(() => {
    if (!validation.valid) {
      setServerCheck({ state: 'idle' });
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setServerCheck({ state: 'checking' });
      try {
        const res = await fetch('/api/validate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(validation.card),
          signal: controller.signal,
        });
        const data = (await res.json()) as { ok?: boolean; cns?: { type?: string } };
        if (!res.ok || !data.ok) {
          if (!controller.signal.aborted) setServerCheck({ state: 'error' });
          return;
        }
        if (!controller.signal.aborted) {
          setServerCheck({ state: 'ok', type: data.cns?.type });
        }
      } catch {
        if (!controller.signal.aborted) setServerCheck({ state: 'offline' });
      }
    }, 700);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [validation.card, validation.valid]);

  function update<K extends keyof CardData>(key: K, value: CardData[K]) {
    setSaved((prev) => ({ ...prev, card: { ...prev.card, [key]: value } }));
  }

  function touch(key: keyof CardData) {
    setTouched((prev) => (prev.has(key) ? prev : new Set(prev).add(key)));
  }

  const errorFor = (key: keyof CardData) => (touched.has(key) ? validation.errors[key] : undefined);

  function updateLayout(patch: Partial<OfficialLayout>) {
    setSaved((prev) => ({ ...prev, layout: { ...prev.layout, ...patch } }));
  }

  function moveLayout(key: DragKey, x: number, y: number) {
    const [xKey, yKey] = DRAG_FIELDS[key];
    const patch: Record<string, number> = {};
    patch[xKey as string] = x;
    patch[yKey as string] = y;
    setSaved((prev) => ({ ...prev, layout: { ...prev.layout, ...patch } }));
  }

  function downloadUrl(url: string, filename: string) {
    const link = document.createElement('a');
    link.download = filename;
    link.href = url;
    link.click();
  }

  async function exportFace(side: CardFace): Promise<string | null> {
    const target = side === 'frente' ? frontRef.current : backRef.current;
    if (!target) return null;
    const { toPng } = await import('html-to-image');
    return toPng(target, { pixelRatio: 3, cacheBust: true });
  }

  async function downloadPng(mode: 'face' | 'both') {
    if (busy) return;
    setBusy(true);
    setMessage('');
    const base = `cartao-sus-${slugify(card.fullName) || 'personalizado'}`;
    try {
      if (mode === 'face') {
        const dataUrl = await exportFace(face);
        if (!dataUrl) throw new Error('sem cartão');
        downloadUrl(dataUrl, `${base}-${face}.png`);
        setMessage('PNG gerado em alta resolução. Confira a pasta de downloads.');
        return;
      }

      const [frontUrl, backUrl] = await Promise.all([exportFace('frente'), exportFace('verso')]);
      if (!frontUrl || !backUrl) throw new Error('sem cartão');
      const [frontImg, backImg] = await Promise.all([loadImage(frontUrl), loadImage(backUrl)]);
      const gap = Math.round(frontImg.width * 0.04);
      const canvas = document.createElement('canvas');
      canvas.width = frontImg.width + backImg.width + gap;
      canvas.height = Math.max(frontImg.height, backImg.height);
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('sem canvas');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(frontImg, 0, 0);
      ctx.drawImage(backImg, frontImg.width + gap, 0);
      downloadUrl(canvas.toDataURL('image/png'), `${base}-frente-verso.png`);
      setMessage('PNG com frente e verso baixado.');
    } catch {
      setMessage('Não foi possível gerar o PNG neste navegador. Use "Imprimir / PDF".');
    } finally {
      setBusy(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!validation.valid) {
      const keys = Object.keys(validation.errors) as (keyof CardData)[];
      setTouched(new Set(keys));
      setMessage('Confira os campos destacados antes de baixar.');
      document.getElementById(fieldIds[keys[0]])?.focus();
      return;
    }
    await downloadPng('face');
  }

  async function handlePhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setMessage('Escolha um arquivo de imagem (JPG, PNG ou WebP).');
      return;
    }
    try {
      const dataUrl = await downscaleImage(file);
      setPhoto(dataUrl);
      setSaved((prev) => ({ ...prev, theme: 'personalizado', themeChosen: true }));
      const stored = savePhoto(dataUrl);
      setMessage(
        stored
          ? 'Imagem aplicada: fundo e cores do cartão vieram dela.'
          : 'Imagem aplicada, mas não coube no armazenamento deste aparelho.',
      );
    } catch {
      setMessage('Não foi possível ler essa imagem. Tente um JPG ou PNG.');
    }
  }

  async function handleGenerate() {
    if (aiBusy) return;
    if (aiPrompt.trim().length < 3) {
      setAiMessage('Descreva o fundo que você quer (pelo menos 3 letras).');
      return;
    }
    const controller = new AbortController();
    aiAbort.current = controller;
    setAiBusy(true);
    setAiMessage('Gerando no Gemini… isso leva alguns segundos.');
    try {
      const raw = await generateBackground({ prompt: aiPrompt, signal: controller.signal });
      const dataUrl = await downscaleDataUrl(raw);
      setPhoto(dataUrl);
      setSaved((prev) => ({ ...prev, theme: 'personalizado', themeChosen: true }));
      const stored = savePhoto(dataUrl);
      setAiMessage(
        stored
          ? 'Fundo gerado e aplicado no cartão.'
          : 'Fundo aplicado, mas não coube no armazenamento deste aparelho.',
      );
    } catch (error) {
      if ((error as Error).name === 'AbortError') {
        setAiMessage('Geração cancelada.');
      } else {
        setAiMessage(
          error instanceof GeminiError ? error.message : 'Não foi possível gerar a imagem.',
        );
      }
    } finally {
      setAiBusy(false);
      aiAbort.current = null;
    }
  }

  function handleCancelGenerate() {
    aiAbort.current?.abort();
  }

  function handleRemovePhoto() {
    clearPhoto();
    setPhoto(null);
    setMessage('Imagem removida do cartão.');
  }

  function handleReset() {
    if (!window.confirm('Apagar os dados preenchidos neste aparelho?')) return;
    clearState();
    clearPhoto();
    setPhoto(null);
    setSaved({
      card: EMPTY_CARD,
      theme: DEFAULT_THEME,
      themeChosen: false,
      face: 'frente',
      veil: DEFAULT_VEIL,
      font: DEFAULT_FONT,
      ink: null,
      layout: { ...DEFAULT_LAYOUT, legalLines: [...DEFAULT_LAYOUT.legalLines] as [string, string, string] },
    });
    setTouched(new Set());
    setMessage('Dados apagados deste aparelho.');
  }

  async function handleInstall() {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') setMessage('App instalado. Abra pelo ícone na tela inicial.');
    setInstallPrompt(null);
  }

  const checkLabel: Record<ServerCheckState, string> = {
    idle: errorCount > 0 ? `${errorCount} campo${errorCount > 1 ? 's' : ''} a conferir` : 'Aguardando seus dados',
    checking: 'Verificando dados…',
    ok: `Dados conferidos · CNS ${serverCheck.type ?? 'válido'}`,
    offline: 'Validado no aparelho (offline)',
    error: 'Servidor indisponível · validação local ativa',
  };

  return (
    <>
      <div className="aurora" aria-hidden="true" />
      <div className="shell">
        <header className="topbar">
          <a className="brand" href="/" aria-label="Meu Cartão SUS — início">
            <span className="brand__mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" role="presentation">
                <path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z" fill="currentColor" />
              </svg>
            </span>
            <span className="brand__text">
              <strong>Meu Cartão SUS</strong>
              <span>personalize · valide · exporte</span>
            </span>
          </a>
          <div className="topbar__actions">
            <span className="privacy-pill">
              <span className="privacy-pill__dot" aria-hidden="true" />
              Dados só neste aparelho
            </span>
            {installPrompt && (
              <button className="btn btn--ghost btn--sm" type="button" onClick={handleInstall}>
                Instalar app
              </button>
            )}
          </div>
        </header>

        <section className="hero">
          <h1>
            Seu cartão do SUS, <span>do seu jeito.</span>
          </h1>
          <p>
            Preencha seus dados, confira o número do CNS e baixe um cartão limpo em PNG ou PDF —
            pronto para imprimir ou manter na tela do celular.
          </p>
        </section>

        <main className="layout">
          <section className="panel form-panel" aria-labelledby="form-title">
            <header className="panel__head">
              <div>
                <h2 id="form-title">Dados do cartão</h2>
                <p>Preenchimento local, sem cadastro nem envio de dados pessoais.</p>
              </div>
              <span className="panel__count">{filledCount}/8</span>
            </header>

            <form onSubmit={handleSubmit} noValidate>
              <div className="form-grid">
                <Field
                  id="fullName"
                  label="Nome completo"
                  className="span-2"
                  error={errorFor('fullName')}
                >
                  <input
                    type="text"
                    id="fullName"
                    name="fullName"
                    placeholder="Ex.: Maria da Silva"
                    value={card.fullName}
                    onChange={(e) => update('fullName', e.target.value)}
                    onBlur={() => touch('fullName')}
                    autoComplete="name"
                    aria-invalid={Boolean(errorFor('fullName'))}
                    aria-describedby={errorFor('fullName') ? 'fullName-message' : undefined}
                  />
                </Field>

                <Field
                  id="motherName"
                  label="Nome da mãe"
                  className="span-2"
                  error={errorFor('motherName')}
                >
                  <input
                    type="text"
                    id="motherName"
                    name="motherName"
                    placeholder="Ex.: Joana da Silva"
                    value={card.motherName}
                    onChange={(e) => update('motherName', e.target.value)}
                    onBlur={() => touch('motherName')}
                    aria-invalid={Boolean(errorFor('motherName'))}
                  />
                </Field>

                <Field id="birthDate" label="Nascimento" error={errorFor('birthDate')}>
                  <input
                    type="date"
                    id="birthDate"
                    name="birthDate"
                    max={today}
                    value={card.birthDate}
                    onChange={(e) => update('birthDate', e.target.value)}
                    onBlur={() => touch('birthDate')}
                    aria-invalid={Boolean(errorFor('birthDate'))}
                  />
                </Field>

                <Field id="sex" label="Sexo" error={errorFor('sex')}>
                  <select
                    id="sex"
                    name="sex"
                    value={card.sex}
                    onChange={(e) => update('sex', e.target.value as CardData['sex'])}
                    onBlur={() => touch('sex')}
                    aria-invalid={Boolean(errorFor('sex'))}
                  >
                    <option value="">Selecione</option>
                    <option value="Feminino">Feminino</option>
                    <option value="Masculino">Masculino</option>
                    <option value="Outro">Outro</option>
                  </select>
                </Field>

                <Field id="cpf" label="CPF" error={errorFor('cpf')}>
                  <input
                    type="text"
                    id="cpf"
                    name="cpf"
                    inputMode="numeric"
                    placeholder="000.000.000-00"
                    value={formatCpf(card.cpf)}
                    onChange={(e) => update('cpf', onlyDigits(e.target.value).slice(0, 11))}
                    onBlur={() => touch('cpf')}
                    autoComplete="off"
                    aria-invalid={Boolean(errorFor('cpf'))}
                  />
                </Field>

                <Field
                  id="cns"
                  label="Número do CNS"
                  error={errorFor('cns')}
                  hint="15 dígitos do Cartão Nacional de Saúde."
                >
                  <input
                    type="text"
                    id="cns"
                    name="cns"
                    inputMode="numeric"
                    placeholder="000 0000 0000 0000"
                    value={card.cns.replace(/(\d{3})(\d{4})(\d{4})(\d{4})/, '$1 $2 $3 $4')}
                    onChange={(e) => update('cns', onlyDigits(e.target.value).slice(0, 15))}
                    onBlur={() => touch('cns')}
                    autoComplete="off"
                    aria-invalid={Boolean(errorFor('cns'))}
                  />
                </Field>

                <Field id="city" label="Município" error={errorFor('city')}>
                  <input
                    type="text"
                    id="city"
                    name="city"
                    placeholder="Ex.: São Paulo"
                    value={card.city}
                    onChange={(e) => update('city', e.target.value)}
                    onBlur={() => touch('city')}
                    autoComplete="address-level2"
                    aria-invalid={Boolean(errorFor('city'))}
                  />
                </Field>

                <Field id="state" label="UF" error={errorFor('state')}>
                  <select
                    id="state"
                    name="state"
                    value={card.state}
                    onChange={(e) => update('state', e.target.value.toUpperCase())}
                    onBlur={() => touch('state')}
                    aria-invalid={Boolean(errorFor('state'))}
                  >
                    <option value="">Selecione</option>
                    {UFS.map((uf) => (
                      <option key={uf} value={uf}>
                        {uf}
                      </option>
                    ))}
                  </select>
                </Field>
              </div>

              <div className={`form-status ${errorCount === 0 ? 'form-status--ok' : ''}`}>
                <span className="form-status__dot" aria-hidden="true" />
                {errorCount === 0
                  ? 'Todos os dados conferem — já pode baixar.'
                  : `${errorCount} campo${errorCount > 1 ? 's' : ''} para corrigir.`}
              </div>

              <div className="actions">
                <button className="btn btn--primary" type="submit" disabled={busy}>
                  {busy ? 'Gerando PNG…' : 'Baixar PNG'}
                </button>
                <button className="btn btn--ghost" type="button" onClick={() => downloadPng('both')} disabled={busy}>
                  Baixar as duas
                </button>
                <button className="btn btn--ghost" type="button" onClick={() => window.print()}>
                  Imprimir / PDF
                </button>
                <button className="btn btn--quiet" type="button" onClick={handleReset}>
                  Limpar
                </button>
              </div>
              <p className="actions__message" role="status" aria-live="polite">
                {message}
              </p>
            </form>
          </section>

          <section className="preview-column" aria-label="Prévia e estilo do cartão">
            <div className="preview-stage">
              <CardPreview
                card={card}
                theme={theme}
                face={face}
                photo={photo}
                veil={veil}
                palette={palette}
                font={font}
                ink={ink}
                layout={layout}
                onMove={moveLayout}
                cardRef={cardRef}
              />
              <div className={`check check--${serverCheck.state}`} role="status">
                <span className="check__dot" aria-hidden="true" />
                {checkLabel[serverCheck.state]}
              </div>
            </div>

            <div className="panel style-panel">
              <div className="style-panel__head">
                <h3>Estilo do cartão</h3>
                <span>Paleta, imagem e fonte</span>
              </div>
              <div className="theme-picker" role="radiogroup" aria-label="Tema do cartão">
                {THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={theme === item.id}
                    className={`theme-option ${theme === item.id ? 'is-active' : ''}`}
                    onClick={() =>
                      setSaved((prev) => ({ ...prev, theme: item.id as ThemeId, themeChosen: true }))
                    }
                  >
                    <span
                      className="theme-option__swatch"
                      style={{
                        background: item.swatch,
                        backgroundImage:
                          item.id === 'personalizado' && photo ? `url(${photo})` : undefined,
                        backgroundSize: 'cover',
                        backgroundPosition: 'center',
                      }}
                      aria-hidden="true"
                    />
                    <span className="theme-option__text">
                      <strong>{item.label}</strong>
                      <span>{item.description}</span>
                    </span>
                  </button>
                ))}
              </div>

              {theme === 'oficial' && (
                <div className="face-picker" role="radiogroup" aria-label="Face do cartão">
                  {(['frente', 'verso'] as CardFace[]).map((item) => (
                    <button
                      key={item}
                      type="button"
                      role="radio"
                      aria-checked={face === item}
                      className={`face-option ${face === item ? 'is-active' : ''}`}
                      onClick={() => setSaved((prev) => ({ ...prev, face: item }))}
                    >
                      {item === 'frente' ? 'Frente' : 'Verso'}
                    </button>
                  ))}
                </div>
              )}

              <div className="text-panel">
                <div className="photo-panel__head">
                  <h4>{theme === 'oficial' ? 'Texto, cores e layout' : 'Texto e fonte'}</h4>
                  <span>
                    {theme === 'oficial' ? 'arraste os elementos na prévia' : 'fonte e cor'}
                  </span>
                </div>
                <div className="font-picker" role="radiogroup" aria-label="Fonte do cartão">
                  {FONTS.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      role="radio"
                      aria-checked={font === item.id}
                      className={`font-option ${font === item.id ? 'is-active' : ''}`}
                      style={{ fontFamily: item.stack }}
                      onClick={() => setSaved((prev) => ({ ...prev, font: item.id }))}
                    >
                      <span className="font-option__sample">Aa</span>
                      <span className="font-option__label" style={{ fontFamily: 'inherit' }}>
                        {item.label}
                      </span>
                    </button>
                  ))}
                </div>
                {theme !== 'oficial' && (
                  <div className="ink-row">
                    <label className="ink-pick">
                      <span>Cor dos textos</span>
                      <input
                        type="color"
                        value={ink ?? palette?.ink ?? '#f8fbff'}
                        onChange={(e) =>
                          setSaved((prev) => ({ ...prev, ink: e.target.value }))
                        }
                        aria-label="Cor dos textos"
                      />
                    </label>
                    <button
                      className="btn btn--quiet btn--sm"
                      type="button"
                      disabled={!ink}
                      onClick={() => setSaved((prev) => ({ ...prev, ink: null }))}
                    >
                      Automática
                    </button>
                  </div>
                )}
                {theme === 'oficial' && <LayoutPanel layout={layout} onChange={updateLayout} />}
              </div>

              <div className="photo-panel">
                <div className="photo-panel__head">
                  <h4>Sua imagem</h4>
                  <span>{photo ? 'aplicada no fundo' : 'opcional, fica só aqui'}</span>
                </div>
                <div className="photo-panel__actions">
                  <label className="btn btn--ghost btn--sm photo-pick">
                    {photo ? 'Trocar imagem' : 'Escolher imagem'}
                    <input type="file" accept="image/*" onChange={handlePhoto} />
                  </label>
                  {photo && (
                    <button className="btn btn--quiet btn--sm" type="button" onClick={handleRemovePhoto}>
                      Remover
                    </button>
                  )}
                </div>
                {photo && (
                  <label className="photo-veil">
                    <span>Véu para o texto aparecer</span>
                    <input
                      type="range"
                      min={0}
                      max={85}
                      step={5}
                      value={Math.round(veil * 100)}
                      onChange={(e) =>
                        setSaved((prev) => ({ ...prev, veil: Number(e.target.value) / 100 }))
                      }
                    />
                    <span className="photo-veil__value">{Math.round(veil * 100)}%</span>
                  </label>
                )}
              </div>
            </div>

            <div className="panel ai-panel">
              <div className="style-panel__head">
                <h3>Fundo com IA</h3>
                <span>Gemini · sua ideia</span>
              </div>
              <label className="ai-field">
                <span>Descreva o fundo</span>
                <textarea
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  rows={3}
                  maxLength={500}
                  placeholder="Ex.: flores cor-de-rosa em aquarela, pétalas suaves, fundo claro"
                />
              </label>
              <div className="ai-suggestions">
                {PROMPT_EXAMPLES.map((example) => (
                  <button
                    key={example}
                    type="button"
                    className="ai-chip"
                    onClick={() => setAiPrompt(example)}
                  >
                    {example.split(',')[0]}
                  </button>
                ))}
              </div>
              <div className="ai-actions">
                <button
                  className="btn btn--primary btn--sm"
                  type="button"
                  onClick={handleGenerate}
                  disabled={aiBusy}
                >
                  {aiBusy ? 'Gerando imagem…' : 'Gerar fundo'}
                </button>
                {aiBusy && (
                  <button className="btn btn--quiet btn--sm" type="button" onClick={handleCancelGenerate}>
                    Cancelar
                  </button>
                )}
              </div>
              <p className="actions__message" role="status" aria-live="polite">
                {aiMessage}
              </p>
              <p className="ai-note">
                A imagem é criada pelo Gemini usando a chave configurada no servidor e contém marca
                d’água SynthID. O texto do seu cartão não é enviado para a IA.
              </p>
            </div>

            <div className="panel tips">
              <h3>Como usar</h3>
              <ul>
                <li>
                  <strong>Onde achar o CNS:</strong> no cartão físico ou no app Meu SUS Digital, na
                  seção “Meu cartão”.
                </li>
                <li>
                  <strong>Monte do seu jeito:</strong> arraste o logo, o título, a caixa de dados e
                  os avisos na prévia; ajuste tamanhos, cores e textos no painel.
                </li>
                <li>
                  <strong>PNG em 3x:</strong> imagem nítida para tela de bloqueio ou impressão
                  pequena. O PDF sai em tamanho real de cartão.
                </li>
                <li>
                  <strong>Sua foto de fundo:</strong> escolha uma imagem no painel de estilo. Ela é
                  reduzida e salva só neste aparelho; use o véu para o texto continuar legível.
                </li>
                <li>
                  <strong>Instale o app:</strong> no Chrome ou Safari use “Adicionar à tela inicial”
                  para abrir offline como um app.
                </li>
              </ul>
            </div>
          </section>
        </main>

        <footer className="foot">
          <p>
            <strong>Aviso:</strong> esta ferramenta cria uma réplica pessoal para organização e
            apresentação. Não substitui o Cartão Nacional de Saúde oficial e não possui validade
            legal. Seus dados ficam no seu navegador e só são enviados ao servidor para conferir os
            dígitos verificadores.
          </p>
          <p className="foot__meta">Feito com React, Express e PWA · sem cadastro · sem anúncios</p>
        </footer>

        <div className="export-stage" aria-hidden="true">
          <CardPreview
            card={card}
            theme={theme}
            face="frente"
            photo={photo}
            veil={veil}
            palette={palette}
            font={font}
            ink={ink}
            layout={layout}
            cardRef={frontRef}
          />
          <CardPreview
            card={card}
            theme={theme}
            face="verso"
            photo={photo}
            veil={veil}
            palette={palette}
            font={font}
            ink={ink}
            layout={layout}
            cardRef={backRef}
          />
        </div>
      </div>
    </>
  );
}
