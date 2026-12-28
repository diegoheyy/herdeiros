import { type Cotacao, type FichaDaCultura } from '../contratos';
import { el } from './elementos';
import { icone } from './icones';
import { duracao, numero } from './textos';

/** No cartão é apertado: "3 min 20 s" vira "3m20s", e o número sai inteiro. */
const curta = (ms: number): string => duracao(ms).replace(/^(\d+) (?:min|h) (\d+) (?:s|min)$/, (t, a, b) => (t.includes(' h ') ? `${a}h${b}m` : `${a}m${b}s`));

const item = (desenho: 'moeda' | 'relogio' | 'caminhonete', classe: string, nome: string, texto: string, ...mais: Node[]) =>
  el('span', { class: classe, title: nome }, icone(desenho), el('span', { class: 'so-leitor' }, `${nome} `), texto, ...mais);

/** As três contas de uma semente, cada uma com o desenho dela: custa, demora e vende. */
export function fichaEmIcones(f: FichaDaCultura): HTMLElement {
  return el(
    'span',
    { class: 'ficha' },
    item('moeda', 'valor', 'custa', numero(f.custo)),
    item('relogio', 'tempo', 'pronta em', curta(f.tempo)),
    item('caminhonete', `venda ${f.tendencia}`, 'vende por', numero(f.hoje), ...(f.tendencia ? [icone(f.tendencia)] : [])),
  );
}

export function detalheDaSemente(nome: string, f: FichaDaCultura, temAdubo: boolean): string {
  return `${nome}: ${duracao(f.tempo)} (${duracao(f.tempoRegada)} se regar) · vende por ${numero(f.hoje)} hoje, média ${numero(f.media)} · lucro ${numero(f.lucro)} por canteiro${temAdubo ? ' · em terra adubada, dobra' : ''}`;
}

/** "Leite vende por 400 hoje, média 400", com a seta quando o dia paga diferente. */
export function vendePor(nome: string, c: Cotacao): HTMLElement {
  return el('span', { class: `vende venda ${c.tendencia}` }, icone('caminhonete'), `${nome} vende por ${numero(c.hoje)} hoje, média ${numero(c.media)}`, ...(c.tendencia ? [icone(c.tendencia)] : []));
}
