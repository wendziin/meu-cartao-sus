import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { CardPreview } from '../src/components/CardPreview';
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
    expect(html).toContain('Documento não oficial');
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

  it('aplica as cores escolhidas na faixa, logo e textos', () => {
    const html = renderToStaticMarkup(
      <CardPreview card={card} theme="oficial" accent="#0b7a45" ink="#123456" />,
    );
    expect(html).toContain('--card-accent:#0b7a45');
    expect(html).toContain('--card-ink:#123456');
  });

  it('mantém o tema antigo disponível', () => {
    const html = renderToStaticMarkup(<CardPreview card={card} theme="oceano" />);
    expect(html).toContain('card--oceano');
    expect(html).toContain('card__inner');
  });
});
