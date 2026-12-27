import {
  LOTE_DA_SEDE,
  MELHORIAS,
  QUADRADOS_NO_LOTE,
  mesmoLugar,
  type EnderecoLote,
  type Estado,
  type IdMelhoria,
  type Regras,
} from '../contratos';
import { ganhoDaMelhoria } from './contas';
import { el } from './elementos';
import { icone, type NomeDoIcone } from './icones';
import { NOME_DA_MELHORIA, faltam, moedas, numero } from './textos';

/**
 * COMPRAS
 *
 * O painel pequeno que aparece acima das ferramentas, com o mapa à vista. Só monta o HTML: quem abre,
 * fecha e manda a ação é `index.ts`.
 */
export type Assunto = { readonly tipo: 'melhorias' } | { readonly tipo: 'lote'; readonly lote: EnderecoLote };

export interface OpcoesDoPainel {
  readonly regras: Regras;
  readonly estado: Estado;
  aoFechar(): void;
  aoComprarLote(lote: EnderecoLote): void;
  aoComprarMelhoria(melhoria: IdMelhoria): void;
  aoFaltar(quanto: number): void;
}

const ICONE_DA_MELHORIA: Record<IdMelhoria, NomeDoIcone> = { mao: 'livre', cesto: 'cesto', regador: 'regador' };

/** Por que este lote não pode ser comprado agora. `null` se pode. */
export function impedimentoDoLote(regras: Regras, estado: Estado, lote: EnderecoLote): string | null {
  if (mesmoLugar(lote, LOTE_DA_SEDE)) return 'Aqui é a sua casa';
  return regras.precoDoLote(estado, lote) === null ? 'Este lote ainda não encosta no seu' : null;
}

/** `null` quando não há mais o que comprar ali, e o painel deve fechar. */
export function montarPainel(assunto: Assunto, o: OpcoesDoPainel): HTMLElement | null {
  return assunto.tipo === 'lote' ? painelDoLote(assunto.lote, o) : painelDasMelhorias(o);
}

function painelDoLote(lote: EnderecoLote, o: OpcoesDoPainel): HTMLElement | null {
  const preco = o.regras.precoDoLote(o.estado, lote);
  if (preco === null) return null;
  const tralhas = o.regras.lote(o.estado, lote).quadrados.filter((q) => q.tralha).length;
  const limpar = tralhas === 0 ? 'mato' : `mato e ${tralhas} ${tralhas === 1 ? 'tralha' : 'tralhas'}`;
  return moldura(
    'Lote vizinho',
    o,
    linha('lote', `Mais ${QUADRADOS_NO_LOTE} quadrados`, `Vem com ${limpar} para limpar`, botaoDePreco(preco, 'Comprar o lote', o, () => o.aoComprarLote(lote))),
  );
}

function painelDasMelhorias(o: OpcoesDoPainel): HTMLElement {
  return moldura(
    'Melhorias',
    o,
    ...MELHORIAS.map((id) => {
      const preco = o.regras.precoDaMelhoria(o.estado, id);
      const nivel = o.estado.melhorias[id];
      const nome = nivel === 0 ? NOME_DA_MELHORIA[id] : `${NOME_DA_MELHORIA[id]} · nível ${nivel}`;
      if (preco === null) return linha(ICONE_DA_MELHORIA[id], nome, 'Já está no máximo', el('span', { class: 'completo' }, 'Pronto'));
      return linha(
        ICONE_DA_MELHORIA[id],
        nome,
        ganhoDaMelhoria(o.regras, o.estado, id),
        botaoDePreco(preco, `Comprar ${NOME_DA_MELHORIA[id].toLowerCase()}`, o, () => o.aoComprarMelhoria(id)),
      );
    }),
  );
}

function moldura(titulo: string, o: OpcoesDoPainel, ...linhas: HTMLElement[]): HTMLElement {
  return el(
    'section',
    { class: 'painel papel', id: 'painel', 'aria-label': titulo },
    el(
      'header',
      {},
      el('h2', {}, titulo),
      el('button', { type: 'button', class: 'fechar', 'aria-label': 'Fechar', 'data-foco': 'fechar', aoClicar: o.aoFechar }, icone('fechar')),
    ),
    ...linhas,
  );
}

function linha(desenho: NomeDoIcone, nome: string, ganho: string, acao: HTMLElement): HTMLElement {
  return el('div', { class: 'compra' }, icone(desenho), el('div', { class: 'ganho' }, el('strong', {}, nome), el('span', {}, ganho)), acao);
}

/** Sem moeda bastante o botão continua ali e responde: diz quanto falta, em vez de ficar mudo. */
function botaoDePreco(preco: number, rotulo: string, o: OpcoesDoPainel, comprar: () => void): HTMLElement {
  const falta = preco - o.estado.moedas;
  return el(
    'button',
    {
      type: 'button',
      class: falta > 0 ? 'preco falta' : 'preco',
      'aria-disabled': falta > 0 ? 'true' : undefined,
      'aria-label': `${rotulo} por ${moedas(preco)}${falta > 0 ? `. ${faltam(falta)}` : ''}`,
      'data-foco': rotulo,
      aoClicar: falta > 0 ? () => o.aoFaltar(falta) : comprar,
    },
    el('span', { class: 'valor' }, icone('moeda'), numero(preco)),
    el('small', {}, falta > 0 ? `${falta === 1 ? 'falta' : 'faltam'} ${numero(falta)}` : 'comprar'),
  );
}
