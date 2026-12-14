import type { CSSProperties, Ref } from 'react';
import { formatBirthDate, formatCpfDisplay, formatCns } from '../../shared/validators';
import type { CardData } from '../../shared/validators';
import { itfBars } from '../../shared/barcode';
import { fontStack, type FontId } from '../lib/fonts';
import { FALLBACK_PALETTE, type ImagePalette } from '../lib/palette';
import { OFFICIAL_ACCENT, OFFICIAL_INK, type CardFace, type ThemeId } from '../lib/themes';

interface CardPreviewProps {
  card: CardData;
  theme: ThemeId;
  face?: CardFace;
  photo?: string | null;
  veil?: number;
  palette?: ImagePalette | null;
  font?: FontId;
  ink?: string | null;
  accent?: string | null;
  cardRef?: Ref<HTMLElement>;
}

function SusCross({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" role="presentation" aria-hidden="true">
      <path d="M18 0h12v18h18v12H30v18H18V30H0V18h18z" fill="currentColor" />
    </svg>
  );
}

function SusLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className={`sus-logo${compact ? ' sus-logo--compact' : ''}`}>
      <span className="sus-logo__cross">
        <SusCross />
      </span>
      <span className="sus-logo__text">
        <strong className="sus-logo__word">SUS</strong>
        <span className="sus-logo__sub">
          Sistema Único
          <br />
          de Saúde
        </span>
      </span>
    </div>
  );
}

function SusBarcode({ digits }: { digits: string }) {
  const { bars, modules } = itfBars(digits);
  if (!bars.length) return <span className="sus-barcode sus-barcode--empty" aria-hidden="true" />;
  return (
    <svg
      className="sus-barcode"
      viewBox={`0 0 ${modules} 48`}
      preserveAspectRatio="none"
      role="presentation"
      aria-hidden="true"
    >
      {bars.map((bar) => (
        <rect key={bar.x} x={bar.x} y={0} width={bar.width} height={48} fill="#111827" />
      ))}
    </svg>
  );
}

export function CardPreview({
  card,
  theme,
  face = 'frente',
  photo,
  veil = 0.3,
  palette,
  font,
  ink,
  accent,
  cardRef,
}: CardPreviewProps) {
  const name = card.fullName || 'Seu nome completo';
  const mother = card.motherName || 'Nome da mãe';
  const birth = formatBirthDate(card.birthDate) || '--/--/----';
  const sex = card.sex || '—';
  const cpf = formatCpfDisplay(card.cpf) || '000.000.000-00';
  const place = card.city ? `${card.city}${card.state ? ` / ${card.state}` : ''}` : 'Município / UF';
  const cns = card.cns ? formatCns(card.cns) : '000 0000 0000 0000';

  const official = theme === 'oficial';
  const custom = theme === 'personalizado';
  const active = custom ? (palette ?? FALLBACK_PALETTE) : null;
  const customInk = ink ?? active?.ink ?? null;
  const officialInk = ink ?? palette?.ink ?? OFFICIAL_INK;
  const officialAccent = accent ?? palette?.accent ?? OFFICIAL_ACCENT;

  const className = [
    'card',
    `card--${theme}`,
    photo ? 'card--photo' : '',
    official || customInk ? 'has-ink' : '',
    font && font !== 'classica' ? 'has-font' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const style = {
    ...(custom && active
      ? {
          '--card-accent': accent ?? active.accent,
          '--card-accent-soft': active.soft,
          '--card-veil-rgb': photo ? active.veilRgb : '120, 130, 148',
        }
      : {}),
    ...(official
      ? {
          '--card-accent': officialAccent,
          '--card-accent-soft': palette?.soft ?? 'rgba(224, 35, 111, 0.16)',
          '--card-ink': officialInk,
          '--card-veil-rgb': photo ? (palette?.veilRgb ?? '250, 250, 255') : '250, 250, 255',
        }
      : {}),
    ...(customInk && !official ? { '--card-ink': customInk } : {}),
    ...(font ? { '--card-font': fontStack(font) } : {}),
  } as CSSProperties;

  if (official) {
    const back = face === 'verso';
    const officialVeil = back ? Math.max(veil, 0.55) : veil;
    return (
      <article
        className={className}
        ref={cardRef}
        style={style}
        aria-label={`Prévia do cartão do SUS — ${back ? 'verso' : 'frente'}`}
      >
        {photo && (
          <div className="card__photo" aria-hidden="true">
            <div className="card__photo-img" style={{ backgroundImage: `url(${photo})` }} />
            <div
              className="card__veil"
              style={{ backgroundColor: `rgba(var(--card-veil-rgb), ${officialVeil})` }}
            />
          </div>
        )}

        {back ? (
          <div className="sus-back">
            <div className="sus-back__band">
              <strong>Sistema Único de Saúde</strong>
              <span className="sus-band__mark">
                <SusCross />
                <span>SUS</span>
              </span>
            </div>

            <div className="sus-back__panel">
              <div className="sus-back__line">
                <span className="sus-back__label">Nome do beneficiário</span>
                <strong className={`sus-back__name${card.fullName ? '' : ' is-empty'}`}>
                  {name}
                </strong>
              </div>

              <div className="sus-back__row sus-back__row--two">
                <div>
                  <span className="sus-back__label">Filiação (mãe)</span>
                  <span className={`sus-back__value${card.motherName ? '' : ' is-empty'}`}>
                    {mother}
                  </span>
                </div>
                <div>
                  <span className="sus-back__label">Município / UF</span>
                  <span className={`sus-back__value${card.city ? '' : ' is-empty'}`}>{place}</span>
                </div>
              </div>

              <div className="sus-back__row">
                <div>
                  <span className="sus-back__label">Data de nasc.</span>
                  <span className={`sus-back__value${card.birthDate ? '' : ' is-empty'}`}>
                    {birth}
                  </span>
                </div>
                <div>
                  <span className="sus-back__label">Sexo</span>
                  <span className={`sus-back__value${card.sex ? '' : ' is-empty'}`}>{sex}</span>
                </div>
                <div>
                  <span className="sus-back__label">CPF</span>
                  <span className={`sus-back__value mono${card.cpf ? '' : ' is-empty'}`}>{cpf}</span>
                </div>
              </div>

              <div className="sus-back__cns">
                <span className={`sus-back__cns-number${card.cns ? '' : ' is-empty'}`}>{cns}</span>
                <SusBarcode digits={card.cns} />
              </div>

              <div className="sus-back__foot">
                <span className="sus-back__pill">Disque Saúde 136</span>
                <p className="sus-back__legal">
                  Este cartão é de uso pessoal e intransferível; em caso de roubo ou perda,
                  comunicar ao Disque Saúde.{' '}
                  <strong>Válido em todo território nacional.</strong>
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="sus-front">
            <div className="sus-front__band">
              <span>Cartão do Usuário</span>
            </div>
            <div className="sus-front__body">
              <SusLogo />
              <div className="sus-front__titles">
                <h2>Cartão Nacional de Saúde</h2>
                <span className="sus-front__note">*Documento não oficial</span>
              </div>
            </div>
          </div>
        )}
      </article>
    );
  }

  const showBody = !(custom && !photo);

  return (
    <article
      className={className}
      ref={cardRef}
      style={style}
      aria-label="Prévia do cartão personalizado"
    >
      {photo && (
        <div className="card__photo" aria-hidden="true">
          <div className="card__photo-img" style={{ backgroundImage: `url(${photo})` }} />
          <div
            className="card__veil"
            style={{ backgroundColor: `rgba(var(--card-veil-rgb), ${veil})` }}
          />
        </div>
      )}
      <div className="card__pattern" aria-hidden="true" />
      <div className="card__shine" aria-hidden="true" />

      {custom && !photo && (
        <div className="card__empty" aria-hidden="true">
          <svg viewBox="0 0 24 24" role="presentation">
            <path
              d="M4 5h16a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1h-6l2 3h-8l2-3H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinejoin="round"
            />
            <circle cx="9" cy="9.5" r="1.8" fill="currentColor" />
            <path d="M5.4 14.6 9 11l2.6 2.6L14 11l4.6 3.6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
          </svg>
          <strong>Sua imagem de fundo</strong>
          <span>Envie uma foto no painel “Estilo do cartão”</span>
        </div>
      )}

      {showBody && (
      <div className="card__inner">
        <header className="card__top">
          <div className="card__brand">
            <span className="card__emblem" aria-hidden="true">
              <svg viewBox="0 0 24 24" role="presentation">
                <path d="M10 3h4v7h7v4h-7v7h-4v-7H3v-4h7z" fill="currentColor" />
              </svg>
            </span>
            <span className="card__brand-text">
              <strong>SUS</strong>
              <span>Cartão Nacional de Saúde</span>
            </span>
          </div>
          <div className="card__chip" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
        </header>

        <div className="card__name">
          <span className="card__label">Nome completo</span>
          <h2 className={card.fullName ? '' : 'is-empty'}>{name}</h2>
        </div>

        <dl className="card__grid">
          <div className="card__field card__field--wide">
            <dt>Nome da mãe</dt>
            <dd className={card.motherName ? '' : 'is-empty'}>{mother}</dd>
          </div>
          <div className="card__field">
            <dt>Nascimento</dt>
            <dd className={card.birthDate ? '' : 'is-empty'}>{birth}</dd>
          </div>
          <div className="card__field">
            <dt>Sexo</dt>
            <dd className={card.sex ? '' : 'is-empty'}>{sex}</dd>
          </div>
          <div className="card__field">
            <dt>CPF</dt>
            <dd className={card.cpf ? 'mono' : 'mono is-empty'}>{cpf}</dd>
          </div>
          <div className="card__field">
            <dt>Município / UF</dt>
            <dd className={card.city ? '' : 'is-empty'}>{place}</dd>
          </div>
        </dl>

        <footer className="card__bottom">
          <div className="card__cns">
            <span className="card__label">CNS</span>
            <span className={`card__cns-number mono${card.cns ? '' : ' is-empty'}`}>{cns}</span>
          </div>
          <div className="card__holo" aria-hidden="true" />
        </footer>
      </div>
      )}
    </article>
  );
}
