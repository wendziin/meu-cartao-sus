import type { CSSProperties, Ref } from 'react';
import { formatBirthDate, formatCpfDisplay, formatCns } from '../../shared/validators';
import type { CardData } from '../../shared/validators';
import { fontStack, type FontId } from '../lib/fonts';
import { FALLBACK_PALETTE, type ImagePalette } from '../lib/palette';
import type { ThemeId } from '../lib/themes';

interface CardPreviewProps {
  card: CardData;
  theme: ThemeId;
  photo?: string | null;
  veil?: number;
  palette?: ImagePalette | null;
  font?: FontId;
  ink?: string | null;
  cardRef?: Ref<HTMLElement>;
}

export function CardPreview({
  card,
  theme,
  photo,
  veil = 0.3,
  palette,
  font,
  ink,
  cardRef,
}: CardPreviewProps) {
  const name = card.fullName || 'Seu nome completo';
  const mother = card.motherName || 'Nome da mãe';
  const birth = formatBirthDate(card.birthDate) || '--/--/----';
  const sex = card.sex || '—';
  const cpf = formatCpfDisplay(card.cpf) || '000.000.000-00';
  const place = card.city ? `${card.city}${card.state ? ` / ${card.state}` : ''}` : 'Município / UF';
  const cns = card.cns ? formatCns(card.cns) : '000 0000 0000 0000';

  const custom = theme === 'personalizado';
  const active = custom ? (palette ?? FALLBACK_PALETTE) : null;
  const customInk = ink ?? active?.ink ?? null;

  const className = [
    'card',
    `card--${theme}`,
    photo ? 'card--photo' : '',
    customInk ? 'has-ink' : '',
    font && font !== 'classica' ? 'has-font' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const style = {
    ...(active
      ? {
          '--card-accent': active.accent,
          '--card-accent-soft': active.soft,
          '--card-veil-rgb': photo ? active.veilRgb : '120, 130, 148',
        }
      : {}),
    ...(customInk ? { '--card-ink': customInk } : {}),
    ...(font ? { '--card-font': fontStack(font) } : {}),
  } as CSSProperties;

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
