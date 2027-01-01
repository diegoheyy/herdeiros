import { FEITOS, PRODUTOS, TODAS_AS_CULTURAS, type IdProduto } from '../contratos';
import { linha, type OpcoesDoPainel } from './compras';
import { el } from './elementos';
import { icone } from './icones';
import { iconeDoProduto, nomeDoProduto } from './negocio';
import { numero } from './textos';

/** OS TOTAIS: a parte de baixo da aba "Metas", com tudo o que já se produziu e vendeu. */
const daTerra: ReadonlySet<IdProduto> = new Set<IdProduto>([...TODAS_AS_CULTURAS, 'laranja', 'banana']);
const daFabrica: ReadonlySet<IdProduto> = new Set<IdProduto>(FEITOS);
const GRUPOS: readonly (readonly [string, (p: IdProduto) => boolean])[] = [
  ['Da terra', (p) => daTerra.has(p)],
  ['Dos bichos', (p) => !daTerra.has(p) && !daFabrica.has(p)],
  ['Das fábricas', (p) => daFabrica.has(p)],
];

export function linhasDosTotais(o: OpcoesDoPainel): HTMLElement[] {
  const { totais } = o.estado;
  if (!totais || !Object.keys(totais.produzido).length) return [];
  const quanto = (p: IdProduto) => totais.produzido[p] ?? 0;
  const vendidos = (p: IdProduto) => totais.vendido[p] ?? 0;
  const tudo = PRODUTOS.reduce((s, p) => s + quanto(p), 0);
  const dia = new Date(totais.desde).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' });
  const resumo = el(
    'div',
    { class: 'resumo-dos-totais' },
    el('span', {}, el('strong', { id: 'total-produzido' }, numero(tudo)), 'produzidos'),
    el('span', {}, el('strong', {}, icone('moeda'), numero(totais.recebido)), 'recebidos nas vendas'),
    el('small', {}, `Contando desde ${dia}`),
  );
  const grupos = GRUPOS.flatMap(([nome, cabe]) => {
    const deles = PRODUTOS.filter((p) => cabe(p) && (quanto(p) > 0 || vendidos(p) > 0)).sort((a, b) => quanto(b) - quanto(a));
    if (!deles.length) return [];
    return [
      el('h3', { class: 'grupo-dos-totais' }, nome),
      ...deles.map((p) => {
        const l = linha(iconeDoProduto(p), nomeDoProduto(p), vendidos(p) ? `${numero(vendidos(p))} vendidos` : 'Nada vendido ainda', el('strong', { class: 'total' }, numero(quanto(p))));
        l.dataset['total'] = p;
        return l;
      }),
    ];
  });
  return [resumo, ...grupos];
}
