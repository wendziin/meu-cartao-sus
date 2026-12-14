import type { Ref } from 'react';
import { formatBirthDate, formatCpfDisplay, formatCns } from '../../shared/validators';
import type { CardData } from '../../shared/validators';
import type { ThemeId } from '../lib/themes';

interface CardPreviewProps {
  card: CardData;
  theme: ThemeId;
  cardRef?: Ref<HTMLElement>;
}

export function CardPreview({ card, theme, cardRef }: CardPreviewProps) {
  const name = card.fullName || 'Seu nome completo';
  const mother = card.motherName || 'Nome da mãe';
  const birth = formatBirthDate(card.birthDate) || '--/--/----';
  const sex = card.sex || '—';
  const cpf = formatCpfDisplay(card.cpf) || '000.000.000-00';
  const place = card.city ? `${card.city}${card.state ? ` / ${card.state}` : ''}` : 'Município / UF';
  const cns = card.cns ? formatCns(card.cns) : '000 0000 0000 0000';

  return (
    <article className={`card card--${theme}`} ref={cardRef} aria-label="Prévia do cartão personalizado">
      <div className="card__pattern" aria-hidden="true" />
      <div className="card__shine" aria-hidden="true" />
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
    </article>
  );
}
