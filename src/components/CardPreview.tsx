import { type CSSProperties, type PointerEvent as ReactPointerEvent, type Ref } from 'react';
import { formatBirthDate, formatCpfDisplay, formatCns } from '../../shared/validators';
import type { CardData } from '../../shared/validators';
import { itfBars } from '../../shared/barcode';
import { fontStack, type FontId } from '../lib/fonts';
import {
  DEFAULT_LAYOUT,
  DRAG_FIELDS,
  clamp,
  hexToRgba,
  type DragKey,
  type OfficialLayout,
} from '../lib/layout';
import { FALLBACK_PALETTE, type ImagePalette } from '../lib/palette';
import type { CardFace, ThemeId } from '../lib/themes';

interface CardPreviewProps {
  card: CardData;
  theme: ThemeId;
  face?: CardFace;
  photo?: string | null;
  veil?: number;
  palette?: ImagePalette | null;
  font?: FontId;
  ink?: string | null;
  layout?: OfficialLayout;
  onMove?: (key: DragKey, x: number, y: number) => void;
  cardRef?: Ref<HTMLElement>;
}

function SusCross({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 100 100" role="presentation" aria-hidden="true">
      <path d="M34 0h32v34h34v32H66v34H34V66H0V34h34z" fill="currentColor" />
    </svg>
  );
}

function SusLogo({
  compact = false,
  color,
  sub = true,
}: {
  compact?: boolean;
  color?: string;
  sub?: boolean;
}) {
  return (
    <div
      className={`sus-logo${compact ? ' sus-logo--compact' : ''}`}
      style={color ? { color } : undefined}
    >
      <strong className="sus-logo__word">SUS</strong>
      <span className="sus-logo__cross">
        <SusCross />
      </span>
      {!compact && sub && (
        <span className="sus-logo__sub">
          Sistema
          <br />
          Único
          <br />
          de Saúde
        </span>
      )}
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
        <rect key={bar.x} x={bar.x} y={0} width={bar.width} height={48} fill="currentColor" />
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
  layout,
  onMove,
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
  const L = layout ?? DEFAULT_LAYOUT;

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
          '--card-accent': active.accent,
          '--card-accent-soft': active.soft,
          '--card-veil-rgb': photo ? active.veilRgb : '120, 130, 148',
        }
      : {}),
    ...(official ? { '--card-veil-rgb': photo ? (palette?.veilRgb ?? '250, 250, 255') : '250, 250, 255' } : {}),
    ...(customInk && !official ? { '--card-ink': customInk } : {}),
    ...(font ? { '--card-font': fontStack(font) } : {}),
    ...(official ? { borderRadius: `${L.radius}px` } : {}),
  } as CSSProperties;

  const dragClass = `sus-drag${onMove ? ' is-editable' : ''}`;

  function startDrag(event: ReactPointerEvent<HTMLElement>, key: DragKey) {
    if (!onMove) return;
    const cardEl = event.currentTarget.closest('.card');
    if (!cardEl) return;
    const rect = cardEl.getBoundingClientRect();
    const [xKey, yKey] = DRAG_FIELDS[key];
    const startX = Number(L[xKey]);
    const startY = Number(L[yKey]);
    const originX = event.clientX;
    const originY = event.clientY;
    event.preventDefault();

    const move = (ev: PointerEvent) => {
      const x = clamp(startX + ((ev.clientX - originX) / rect.width) * 100, 0, 88);
      const y = clamp(startY + ((ev.clientY - originY) / rect.height) * 100, 0, 88);
      onMove(key, Math.round(x * 10) / 10, Math.round(y * 10) / 10);
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
      window.removeEventListener('pointercancel', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  }

  if (official) {
    const back = face === 'verso';
    return (
      <article
        className={className}
        ref={cardRef}
        style={style}
        aria-label={`Prévia do cartão do SUS — ${back ? 'verso' : 'frente'}`}
      >
        {photo && (
          <div className="card__photo" aria-hidden="true">
            <div
              className="card__photo-img"
              style={{
                backgroundImage: `url(${photo})`,
                transform: `scale(${L.bgZoom / 100})`,
              }}
            />
            <div
              className="card__veil"
              style={{ backgroundColor: `rgba(var(--card-veil-rgb), ${veil})` }}
            />
          </div>
        )}

        {back ? (
          <div className="sus-back">
            <div
              className="sus-back__band"
              style={{ background: L.stripColor, color: L.stripInk }}
            >
              <strong style={{ fontSize: `${L.stripBackSize}cqw` }}>{L.stripBackText}</strong>
            </div>

            <div
              className={`${dragClass} sus-back__panel`}
              onPointerDown={(event) => startDrag(event, 'box')}
              style={
                {
                  left: `${L.boxX}%`,
                  top: `${L.boxY}%`,
                  width: `${L.boxW}%`,
                  height: `${L.boxH}%`,
                  background: hexToRgba(L.boxBg, L.boxOpacity),
                  color: L.dataColor,
                  '--data-size': L.dataSize,
                } as CSSProperties
              }
            >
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

              <div className="sus-back__row sus-back__row--three">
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
                <span className="sus-back__label">CNS</span>
                <span className={`sus-back__cns-number${card.cns ? '' : ' is-empty'}`}>{cns}</span>
                {L.showBarcode && <SusBarcode digits={card.cns} />}
              </div>
            </div>

            <span
              className={`${dragClass} sus-back__pill`}
              onPointerDown={(event) => startDrag(event, 'badge')}
              style={{
                left: `${L.badgeX}%`,
                top: `${L.badgeY}%`,
                fontSize: `${L.badgeSize}cqw`,
                color: L.badgeColor,
                borderColor: L.badgeColor,
              }}
            >
              {L.badgeText}
            </span>

            <p
              className={`${dragClass} sus-back__legal`}
              onPointerDown={(event) => startDrag(event, 'legal')}
              style={{
                left: `${L.legalX}%`,
                top: `${L.legalY}%`,
                width: `${L.legalW}%`,
                fontSize: `${L.legalSize}cqw`,
                color: L.legalColor,
              }}
            >
              <span>{L.legalLines[0]}</span>
              <span>{L.legalLines[1]}</span>
              <strong>{L.legalLines[2]}</strong>
            </p>

            <div
              className={`${dragClass} sus-back__brand`}
              onPointerDown={(event) => startDrag(event, 'backLogo')}
              style={{
                left: `${L.backLogoX}%`,
                top: `${L.backLogoY}%`,
                transform: `scale(${L.backLogoScale})`,
              }}
            >
              <SusLogo compact color={L.backLogoColor} />
            </div>
          </div>
        ) : (
          <div className="sus-front">
            <div
              className="sus-front__band"
              style={{ background: L.stripColor, color: L.stripInk }}
            >
              <span style={{ fontSize: `${L.stripFrontSize}cqw` }}>{L.stripFrontText}</span>
            </div>
            <div className="sus-front__body">
              <div
                className={dragClass}
                onPointerDown={(event) => startDrag(event, 'frontLogo')}
                style={{
                  left: `${L.frontLogoX}%`,
                  top: `${L.frontLogoY}%`,
                  transform: `scale(${L.frontLogoScale})`,
                }}
              >
                <SusLogo color={L.frontLogoColor} sub={L.frontLogoSub} />
              </div>
              <div
                className={`${dragClass} sus-front__title`}
                onPointerDown={(event) => startDrag(event, 'frontTitle')}
                style={{
                  left: `${L.frontTitleX}%`,
                  top: `${L.frontTitleY}%`,
                  fontSize: `${L.frontTitleSize}cqw`,
                  color: L.frontTitleColor,
                }}
              >
                {L.frontTitleText}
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
