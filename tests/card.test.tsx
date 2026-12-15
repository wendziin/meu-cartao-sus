import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CardPreview } from '../src/components/CardPreview';
import { DEFAULT_LAYOUT } from '../src/lib/layout';
import { EMPTY_CARD } from '../shared/validators';

const card = {
  ...EMPTY_CARD,
  fullName: 'Maria da Silva',
  motherName: 'Joana da Silva',
  birthDate: '1986-10-14',
  sex: 'Feminino' as const,
  cpf: '17538045660',
  cns: '898000000043208',
  city: 'São Paulo',
  state: 'SP',
};

describe('cartão oficial do SUS', () => {
  it('monta a frente com faixa, logo e título', () => {
    const html = renderToStaticMarkup(<CardPreview card={card} theme="oficial" face="frente" />);
    expect(html).toContain('card--oficial');
    expect(html).toContain('sus-front');
    expect(html).toContain('Cartão do Usuário');
    expect(html).toContain('Cartão Nacional de Saúde');
    expect(html).toContain('sus-front__title');
    expect(html).toContain('sus-logo__word');
    expect(html).not.toContain('Maria da Silva');
    expect(html).not.toContain('card__inner');
  });

  it('monta o verso com dados, CNS e código de barras', () => {
    const html = renderToStaticMarkup(<CardPreview card={card} theme="oficial" face="verso" />);
    expect(html).toContain('Sistema Único de Saúde');
    expect(html).toContain('Nome do beneficiário');
    expect(html).toContain('Maria da Silva');
    expect(html).toContain('14/10/1986');
    expect(html).toContain('175.380.456-60');
    expect(html).toContain('898 0000 0004 3208');
    expect(html).toContain('sus-barcode');
    expect(html).toContain('Disque Saúde 136');
    expect((html.match(/<rect /g) ?? []).length).toBeGreaterThan(40);
  });

  it('mostra barras vazias quando ainda não há CNS', () => {
    const html = renderToStaticMarkup(<CardPreview card={EMPTY_CARD} theme="oficial" face="verso" />);
    expect(html).toContain('sus-barcode--empty');
  });

  it('aplica cores, tamanhos e textos do layout editável', () => {
    const html = renderToStaticMarkup(
      <CardPreview
        card={card}
        theme="oficial"
        face="verso"
        layout={{
          ...DEFAULT_LAYOUT,
          stripColor: '#0b7a45',
          stripInk: '#f5f5f5',
          stripBackText: 'Saúde do Usuário',
          badgeText: 'Disque 136',
          badgeColor: '#123456',
          legalColor: '#0f172a',
          boxBg: '#fafafa',
          boxOpacity: 0.9,
        }}
      />,
    );
    expect(html).toContain('background:#0b7a45');
    expect(html).toContain('color:#f5f5f5');
    expect(html).toContain('Saúde do Usuário');
    expect(html).toContain('Disque 136');
    expect(html).toContain('border-color:#123456');
    expect(html).toContain('rgba(250, 250, 250, 0.9)');
  });

  it('permite arrastar os elementos quando há callback de movimento', () => {
    const html = renderToStaticMarkup(
      <CardPreview card={card} theme="oficial" onMove={() => undefined} />,
    );
    expect(html).toContain('sus-drag is-editable');
  });

  it('respeita o título e a exibição do código de barras', () => {
    const html = renderToStaticMarkup(
      <CardPreview
        card={card}
        theme="oficial"
        face="verso"
        layout={{ ...DEFAULT_LAYOUT, showBarcode: false }}
      />,
    );
    expect(html).not.toContain('sus-barcode');
  });

  it('mantém o tema antigo disponível', () => {
    const html = renderToStaticMarkup(<CardPreview card={card} theme="oceano" />);
    expect(html).toContain('card--oceano');
    expect(html).toContain('card__inner');
  });
});
