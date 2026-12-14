import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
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
import { clearState, loadState, saveState } from './lib/storage';
import { DEFAULT_THEME, THEMES, type ThemeId } from './lib/themes';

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

export function App() {
  const [saved, setSaved] = useState(() => loadState());
  const [touched, setTouched] = useState<Set<keyof CardData>>(() => new Set());
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [serverCheck, setServerCheck] = useState<ServerCheck>({ state: 'idle' });
  const [installPrompt, setInstallPrompt] = useState<InstallPromptEvent | null>(null);
  const cardRef = useRef<HTMLElement>(null);

  const { card, theme } = saved;
  const validation = useMemo(() => validateCard(card), [card]);
  const errorCount = Object.keys(validation.errors).length;
  const filledCount = (Object.keys(fieldIds) as (keyof CardData)[]).filter((key) =>
    String(card[key] ?? '').trim(),
  ).length;

  useEffect(() => {
    saveState(saved);
  }, [saved]);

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

  async function downloadPng() {
    if (!cardRef.current || busy) return;
    setBusy(true);
    setMessage('');
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(cardRef.current, { pixelRatio: 3, cacheBust: true });
      const link = document.createElement('a');
      link.download = `cartao-sus-${slugify(card.fullName) || 'personalizado'}.png`;
      link.href = dataUrl;
      link.click();
      setMessage('PNG gerado em alta resolução. Confira a pasta de downloads.');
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
    await downloadPng();
  }

  function handleReset() {
    if (!window.confirm('Apagar os dados preenchidos neste aparelho?')) return;
    clearState();
    setSaved({ card: EMPTY_CARD, theme: DEFAULT_THEME });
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
              <CardPreview card={card} theme={theme} cardRef={cardRef} />
              <div className={`check check--${serverCheck.state}`} role="status">
                <span className="check__dot" aria-hidden="true" />
                {checkLabel[serverCheck.state]}
              </div>
            </div>

            <div className="panel style-panel">
              <div className="style-panel__head">
                <h3>Estilo do cartão</h3>
                <span>Escolha a paleta</span>
              </div>
              <div className="theme-picker" role="radiogroup" aria-label="Tema do cartão">
                {THEMES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    role="radio"
                    aria-checked={theme === item.id}
                    className={`theme-option ${theme === item.id ? 'is-active' : ''}`}
                    onClick={() => setSaved((prev) => ({ ...prev, theme: item.id as ThemeId }))}
                  >
                    <span className="theme-option__swatch" style={{ background: item.swatch }} aria-hidden="true" />
                    <span className="theme-option__text">
                      <strong>{item.label}</strong>
                      <span>{item.description}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="panel tips">
              <h3>Como usar</h3>
              <ul>
                <li>
                  <strong>Onde achar o CNS:</strong> no cartão físico ou no app Meu SUS Digital, na
                  seção “Meu cartão”.
                </li>
                <li>
                  <strong>PNG em 3x:</strong> imagem nítida para tela de bloqueio ou impressão
                  pequena. O PDF sai em tamanho real de cartão.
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
      </div>
    </>
  );
}
