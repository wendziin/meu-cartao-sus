import type { OfficialLayout } from '../lib/layout';

interface LayoutPanelProps {
  layout: OfficialLayout;
  onChange: (patch: Partial<OfficialLayout>) => void;
}

function RangeField({
  label,
  value,
  min,
  max,
  step = 1,
  suffix = '%',
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="layout-range">
      <span>
        {label} <em>{value}{suffix}</em>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function ColorField({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="layout-color">
      <span>{label}</span>
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
      />
    </label>
  );
}

function TextField({
  label,
  value,
  onChange,
  wide = false,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  wide?: boolean;
}) {
  return (
    <label className={`layout-field${wide ? ' layout-field--wide' : ''}`}>
      <span>{label}</span>
      <input type="text" value={value} onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function LayoutPanel({ layout, onChange }: LayoutPanelProps) {
  return (
    <div className="layout-panel">
      <details className="layout-section" open>
        <summary>Faixas e textos</summary>
        <div className="layout-grid">
          <ColorField label="Fundo da faixa" value={layout.stripColor} onChange={(v) => onChange({ stripColor: v })} />
          <ColorField label="Texto da faixa" value={layout.stripInk} onChange={(v) => onChange({ stripInk: v })} />
          <RangeField
            label="Texto da faixa (frente)"
            value={layout.stripFrontSize}
            min={1}
            max={5}
            step={0.05}
            suffix="%"
            onChange={(v) => onChange({ stripFrontSize: v })}
          />
          <RangeField
            label="Título da faixa (verso)"
            value={layout.stripBackSize}
            min={1.5}
            max={7}
            step={0.05}
            suffix="%"
            onChange={(v) => onChange({ stripBackSize: v })}
          />
          <TextField
            label="Texto da faixa da frente"
            value={layout.stripFrontText}
            onChange={(v) => onChange({ stripFrontText: v })}
            wide
          />
          <TextField
            label="Texto da faixa do verso"
            value={layout.stripBackText}
            onChange={(v) => onChange({ stripBackText: v })}
            wide
          />
        </div>
      </details>

      <details className="layout-section" open>
        <summary>Frente</summary>
        <div className="layout-grid">
          <ColorField label="Cor do logo" value={layout.frontLogoColor} onChange={(v) => onChange({ frontLogoColor: v })} />
          <RangeField
            label="Tamanho do logo"
            value={layout.frontLogoScale}
            min={0.5}
            max={1.8}
            step={0.05}
            suffix="×"
            onChange={(v) => onChange({ frontLogoScale: v })}
          />
          <RangeField
            label="Logo — horizontal"
            value={layout.frontLogoX}
            min={0}
            max={80}
            step={0.5}
            onChange={(v) => onChange({ frontLogoX: v })}
          />
          <RangeField
            label="Logo — vertical"
            value={layout.frontLogoY}
            min={0}
            max={80}
            step={0.5}
            onChange={(v) => onChange({ frontLogoY: v })}
          />
          <label className="layout-check">
            <input
              type="checkbox"
              checked={layout.frontLogoSub}
              onChange={(event) => onChange({ frontLogoSub: event.target.checked })}
            />
            Mostrar “Sistema Único de Saúde” ao lado da cruz
          </label>
          <TextField label="Título da frente" value={layout.frontTitleText} onChange={(v) => onChange({ frontTitleText: v })} wide />
          <ColorField label="Cor do título" value={layout.frontTitleColor} onChange={(v) => onChange({ frontTitleColor: v })} />
          <RangeField
            label="Tamanho do título"
            value={layout.frontTitleSize}
            min={2}
            max={7}
            step={0.05}
            suffix="%"
            onChange={(v) => onChange({ frontTitleSize: v })}
          />
          <RangeField
            label="Título — horizontal"
            value={layout.frontTitleX}
            min={0}
            max={80}
            step={0.5}
            onChange={(v) => onChange({ frontTitleX: v })}
          />
          <RangeField
            label="Título — vertical"
            value={layout.frontTitleY}
            min={0}
            max={80}
            step={0.5}
            onChange={(v) => onChange({ frontTitleY: v })}
          />
        </div>
      </details>

      <details className="layout-section">
        <summary>Verso — caixa de dados</summary>
        <div className="layout-grid">
          <ColorField label="Fundo da caixa" value={layout.boxBg} onChange={(v) => onChange({ boxBg: v })} />
          <ColorField label="Texto dos dados" value={layout.dataColor} onChange={(v) => onChange({ dataColor: v })} />
          <RangeField
            label="Opacidade da caixa"
            value={Math.round(layout.boxOpacity * 100)}
            min={0}
            max={100}
            onChange={(v) => onChange({ boxOpacity: v / 100 })}
          />
          <RangeField
            label="Tamanho do texto"
            value={layout.dataSize}
            min={1.6}
            max={4.5}
            step={0.1}
            suffix="%"
            onChange={(v) => onChange({ dataSize: v })}
          />
          <RangeField
            label="Largura da caixa"
            value={layout.boxW}
            min={35}
            max={88}
            step={0.5}
            onChange={(v) => onChange({ boxW: v })}
          />
          <RangeField
            label="Altura da caixa"
            value={layout.boxH}
            min={25}
            max={70}
            step={0.5}
            onChange={(v) => onChange({ boxH: v })}
          />
          <RangeField
            label="Caixa — horizontal"
            value={layout.boxX}
            min={0}
            max={60}
            step={0.5}
            onChange={(v) => onChange({ boxX: v })}
          />
          <RangeField
            label="Caixa — vertical"
            value={layout.boxY}
            min={0}
            max={70}
            step={0.5}
            onChange={(v) => onChange({ boxY: v })}
          />
          <label className="layout-check">
            <input
              type="checkbox"
              checked={layout.showBarcode}
              onChange={(event) => onChange({ showBarcode: event.target.checked })}
            />
            Exibir código de barras do CNS
          </label>
        </div>
      </details>

      <details className="layout-section">
        <summary>Verso — selo e avisos</summary>
        <div className="layout-grid">
          <TextField label="Texto do selo" value={layout.badgeText} onChange={(v) => onChange({ badgeText: v })} wide />
          <ColorField label="Cor do selo" value={layout.badgeColor} onChange={(v) => onChange({ badgeColor: v })} />
          <RangeField
            label="Tamanho do selo"
            value={layout.badgeSize}
            min={1}
            max={4}
            step={0.05}
            suffix="%"
            onChange={(v) => onChange({ badgeSize: v })}
          />
          <RangeField
            label="Selo — horizontal"
            value={layout.badgeX}
            min={0}
            max={80}
            step={0.5}
            onChange={(v) => onChange({ badgeX: v })}
          />
          <RangeField
            label="Selo — vertical"
            value={layout.badgeY}
            min={0}
            max={90}
            step={0.5}
            onChange={(v) => onChange({ badgeY: v })}
          />
          <ColorField label="Cor dos avisos" value={layout.legalColor} onChange={(v) => onChange({ legalColor: v })} />
          <RangeField
            label="Tamanho dos avisos"
            value={layout.legalSize}
            min={0.8}
            max={3}
            step={0.05}
            suffix="%"
            onChange={(v) => onChange({ legalSize: v })}
          />
          <RangeField
            label="Avisos — horizontal"
            value={layout.legalX}
            min={0}
            max={60}
            step={0.5}
            onChange={(v) => onChange({ legalX: v })}
          />
          <RangeField
            label="Avisos — vertical"
            value={layout.legalY}
            min={0}
            max={92}
            step={0.5}
            onChange={(v) => onChange({ legalY: v })}
          />
          <RangeField
            label="Largura dos avisos"
            value={layout.legalW}
            min={30}
            max={80}
            step={0.5}
            onChange={(v) => onChange({ legalW: v })}
          />
          {[0, 1, 2].map((index) => (
            <TextField
              key={index}
              label={`Aviso ${index + 1}`}
              value={layout.legalLines[index]}
              onChange={(value) => {
                const next = [...layout.legalLines] as [string, string, string];
                next[index] = value;
                onChange({ legalLines: next });
              }}
              wide
            />
          ))}
        </div>
      </details>

      <details className="layout-section">
        <summary>Verso — logo</summary>
        <div className="layout-grid">
          <ColorField label="Cor do logo" value={layout.backLogoColor} onChange={(v) => onChange({ backLogoColor: v })} />
          <RangeField
            label="Tamanho do logo"
            value={layout.backLogoScale}
            min={0.4}
            max={1.8}
            step={0.05}
            suffix="×"
            onChange={(v) => onChange({ backLogoScale: v })}
          />
          <RangeField
            label="Logo — horizontal"
            value={layout.backLogoX}
            min={0}
            max={90}
            step={0.5}
            onChange={(v) => onChange({ backLogoX: v })}
          />
          <RangeField
            label="Logo — vertical"
            value={layout.backLogoY}
            min={0}
            max={90}
            step={0.5}
            onChange={(v) => onChange({ backLogoY: v })}
          />
        </div>
      </details>

      <details className="layout-section">
        <summary>Fundo e bordas</summary>
        <div className="layout-grid">
          <RangeField
            label="Zoom da imagem"
            value={layout.bgZoom}
            min={100}
            max={220}
            onChange={(v) => onChange({ bgZoom: v })}
          />
          <RangeField
            label="Arredondamento dos cantos"
            value={layout.radius}
            min={0}
            max={36}
            suffix="px"
            onChange={(v) => onChange({ radius: v })}
          />
        </div>
      </details>
    </div>
  );
}
