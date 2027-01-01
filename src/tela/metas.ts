import type { IdProduto, Meta, SituacaoDaMeta, TipoDeMeta } from '../contratos';
import { moldura, type OpcoesDoPainel } from './compras';
import { el } from './elementos';
import { icone } from './icones';
import { linhasDosTotais } from './totais';
import { numero } from './textos';

/** AS METAS: a aba "Metas" de "Minha fazenda", com as três metas em cima e os totais embaixo. */
export interface AcoesDasMetas {
  receber(numeroDaMeta: number): void;
  trocar(numeroDaMeta: number): void;
}

/** Como se diz cada produto depois de um número. */
const VARIOS: Readonly<Record<IdProduto, string>> = {
  alface: 'alfaces', cenoura: 'cenouras', milho: 'milhos', tomate: 'tomates', batata: 'batatas', feijao: 'feijões', morango: 'morangos',
  abobora: 'abóboras', trigo: 'trigos', cana: 'canas', cafe: 'cafés', laranja: 'laranjas', banana: 'bananas', ovo: 'ovos', leite: 'de leite',
  trufa: 'trufas', mel: 'de mel', farinha: 'de farinha', fuba: 'de fubá', queijo: 'queijos', acucar: 'de açúcar', geleia: 'geleias',
  doce: 'doces', pao: 'pães', bolo: 'bolos', torrado: 'de café torrado',
};
/** O que sai da terra se colhe; o resto se produz. */
const DA_TERRA: ReadonlySet<IdProduto> = new Set<IdProduto>(['alface', 'cenoura', 'milho', 'tomate', 'batata', 'feijao', 'morango', 'abobora', 'trigo', 'cana', 'cafe', 'laranja', 'banana']);

/** "90 mil" e "2,5 mi" em vez do número comprido. */
export function redondo(n: number): string {
  if (n >= 1e6) return `${numero(Math.floor(n / 1e5) / 10)} mi`.replace(/\u00a0/g, ' ');
  return n >= 10_000 && n % 1000 === 0 ? `${numero(n / 1000)} mil` : numero(n);
}

const niveis = (n: number) => (n === 1 ? '1 nível' : `${numero(n)} níveis`);
const FRASE: Readonly<Record<TipoDeMeta, (m: Meta) => string>> = {
  produzir: (m) => `${DA_TERRA.has(m.produto!) ? 'Colher' : 'Produzir'} ${numero(m.alvo)} ${VARIOS[m.produto!]}`,
  vender: (m) => `Vender ${numero(m.alvo)} ${VARIOS[m.produto!]}`,
  receber: (m) => `Ganhar ${redondo(m.alvo)} com vendas`,
  lotes: (m) => `Ter mais ${m.alvo === 1 ? '1 lote' : `${numero(m.alvo)} lotes`}`,
  casa: (m) => `Subir a casa ${niveis(m.alvo)}`,
  fabricas: (m) => `Mais ${niveis(m.alvo)} em fábricas`,
  obras: (m) => `Mais ${niveis(m.alvo)} em água e energia`,
};
export const fraseDaMeta = (m: Meta): string => FRASE[m.tipo](m);

function cartao({ meta, feito, pronta }: SituacaoDaMeta, o: OpcoesDoPainel): HTMLElement {
  const barra = el('span', { class: 'trilho' }, el('i', { class: 'enchimento', style: `width:${Math.round((feito / Math.max(1, meta.alvo)) * 100)}%` }));
  const botao = pronta
    ? el('button', { type: 'button', class: 'forte receber', 'data-foco': `meta ${meta.numero}`, 'data-meta-receber': meta.numero, aoClicar: () => o.metas.receber(meta.numero) }, 'Receber')
    : el('button', { type: 'button', class: 'trocar', 'data-foco': `meta ${meta.numero}`, 'data-meta-trocar': meta.numero, 'aria-label': `Trocar a meta: ${fraseDaMeta(meta)}`, aoClicar: () => o.metas.trocar(meta.numero) }, 'Trocar');
  return el(
    'div',
    { class: `meta${pronta ? ' pronta' : ''}`, 'data-meta': meta.numero },
    el(
      'div',
      { class: 'ganho' },
      el('strong', {}, fraseDaMeta(meta)),
      el('span', { class: 'progresso' }, barra, el('span', { class: 'quanto' }, `${redondo(feito)} de ${redondo(meta.alvo)}`)),
      el('span', { class: 'premio' }, 'Prêmio:', icone('moeda'), redondo(meta.moedas)),
    ),
    botao,
  );
}

export function painelDasMetas(o: OpcoesDoPainel): HTMLElement | null {
  const s = o.regras.metas(o.estado);
  const totais = linhasDosTotais(o);
  if (!s && !totais.length) return null;
  const partes: HTMLElement[] = [];
  if (s) {
    const bandeiras = s.feitas === 0 ? 'Cada meta cumprida põe uma bandeirinha no quintal.' : `${numero(s.feitas)} ${s.feitas === 1 ? 'bandeirinha' : 'bandeirinhas'} no quintal.`;
    partes.push(el('p', { class: 'salario', id: 'bandeirinhas' }, bandeiras), ...s.metas.map((m) => cartao(m, o)));
    if (totais.length) partes.push(el('h3', { class: 'grupo-dos-totais totais-de-tudo' }, 'Totais'));
  }
  return moldura('Metas', o, ...partes, ...totais);
}
