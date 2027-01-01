import {
  PRODUTOS,
  TODAS_AS_CULTURAS,
  tempoDeJogo,
  type IdCultura,
  type IdProduto,
  type ItemDoPedido,
  type Produtos,
} from '../contratos';
import { nomeDoSetor } from './campo';
import { botaoDePreco, linha, moldura, type OpcoesDoPainel } from './compras';
import { el } from './elementos';
import { icone, type NomeDoIcone } from './icones';
import { fichaEmIcones, vendePor } from './ficha';
import { NOME_DA_CULTURA, NOME_DA_FRUTA, NOME_DO_FEITO, numero } from './textos';

/**
 * PEDIDOS, PAIOL, NÍVEL E LICENÇAS
 *
 * Os painéis da Etapa 2: tocar no quadro, no paiol ou na casa. Tudo o que é conta vem das regras.
 */
const NOME_DO_QUE_NAO_E_PLANTA = { ovo: 'Ovo', leite: 'Leite', trufa: 'Trufa', mel: 'Mel', ...NOME_DA_FRUTA, ...NOME_DO_FEITO } as const;
export const nomeDoProduto = (p: IdProduto): string => (p in NOME_DO_QUE_NAO_E_PLANTA ? NOME_DO_QUE_NAO_E_PLANTA[p as keyof typeof NOME_DO_QUE_NAO_E_PLANTA] : NOME_DA_CULTURA[p as IdCultura]);
export const iconeDoProduto = (p: IdProduto): NomeDoIcone => (p === 'ovo' ? 'galinha' : p);
const lista = (q: Produtos) => PRODUTOS.flatMap((p) => ((q[p] ?? 0) > 0 ? [[p, q[p]!] as const] : []));

/** Quanto falta, sem segundo correndo: o painel só é refeito quando o texto muda. */
export function chegaEm(ms: number): string {
  return ms <= 60_000 ? 'Outro pedido já está chegando' : `Outro pedido chega em ${Math.ceil(ms / 60_000)} min`;
}

const tempo = (o: OpcoesDoPainel) => tempoDeJogo(o.estado.relogio, o.hora());

/** O que, se mudar com o relógio, pede o painel refeito. */
export function marcaDoRelogio(o: Pick<OpcoesDoPainel, 'regras' | 'estado' | 'hora'>): string {
  const agora = tempoDeJogo(o.estado.relogio, o.hora());
  const pedidos = o.regras.pedidos(o.estado, agora).map((p) => (p.jaChegou ? '' : chegaEm(p.chegaEm - agora)));
  const precos = PRODUTOS.map((p) => o.regras.precoDeHoje(o.estado, p, agora).preco);
  return `${pedidos.join()}|${precos.join()}`;
}

/** Um item do pedido da vez: quanto já há, e de onde vem o resto. */
function andamento(i: ItemDoPedido, o: OpcoesDoPainel): HTMLElement {
  const setor = o.estado.campo?.setores.find((s) => s.id === i.setor);
  const nome = nomeDoProduto(i.produto);
  const texto = i.situacao === 'tem' ? 'Guardado' : i.situacao === 'vem' ? (setor ? `Vem da ${nomeDoSetor(setor)}` : 'Sendo feito') : `Ninguém faz ${nome.toLowerCase()}`;
  return el(
    'div',
    { class: i.situacao === 'tem' ? 'andamento pronto' : 'andamento' },
    icone(iconeDoProduto(i.produto)),
    el(
      'span',
      { class: 'ganho' },
      el('span', { class: 'quanto' }, el('strong', {}, nome), el('span', {}, `${numero(i.tem)} de ${numero(i.pede)}`)),
      el('span', { class: 'trilho' }, el('i', { class: 'enchimento', style: `width:${Math.round((100 * i.tem) / i.pede)}%` })),
      el('span', { class: i.situacao === 'ninguem' ? 'parado' : '' }, texto),
    ),
  );
}

export function painelDosPedidos(o: OpcoesDoPainel): HTMLElement | null {
  if (!o.estado.negocio) return null;
  const agora = tempo(o);
  const vende = !!o.estado.gente?.ajudantes.some((a) => a.funcao === 'vender');
  // O da vez vem primeiro, aberto; os outros, resumidos.
  const naOrdem = o.regras.pedidos(o.estado, agora).map((pedido, vaga) => ({ pedido, vaga })).sort((a, b) => Number(b.pedido.naFila === 0) - Number(a.pedido.naFila === 0));
  const linhas = naOrdem.map(({ pedido, vaga }) => {
    if (!pedido.jaChegou) return el('div', { class: 'pedido vazio' }, el('span', {}, chegaEm(pedido.chegaEm - agora)));
    const falta = lista(pedido.falta);
    const daVez = pedido.naFila === 0;
    const ninguem = pedido.itens.filter((i) => i.situacao === 'ninguem').map((i) => nomeDoProduto(i.produto).toLowerCase());
    const itens = daVez
      ? el(
          'div',
          { class: 'da-vez' },
          el('p', { class: 'titulo-da-vez' }, el('strong', {}, 'Pedido da vez'), el('span', {}, falta.length ? (vende ? 'Sai sozinho quando completar' : 'O paiol está guardando para ele') : 'Completo')),
          ...pedido.itens.map((i) => andamento(i, o)),
        )
      : el(
          'div',
          { class: 'itens-do-pedido' },
          ...pedido.itens.map((i) => el('span', { class: i.situacao === 'tem' ? 'item-pedido' : 'item-pedido falta', title: nomeDoProduto(i.produto) }, icone(iconeDoProduto(i.produto)), `${numero(i.pede)} ${nomeDoProduto(i.produto).toLowerCase()}`)),
          ninguem.length ? el('span', { class: 'aviso-do-pedido parado' }, `Ninguém faz ${ninguem.join(' nem ')}`) : null,
        );
    const premio = el('div', { class: 'premio' }, el('span', { class: 'valor' }, icone('moeda'), numero(pedido.pedido.moedas)), el('span', { class: 'valor' }, icone('estrela'), numero(pedido.pedido.experiencia)));
    const entregar = el(
      'button',
      {
        type: 'button',
        class: falta.length ? 'preco falta' : 'preco',
        'data-foco': `entregar${vaga}`,
        'data-entregar': vaga,
        aoClicar: falta.length ? () => o.aoAvisar(`Falta ${falta.map(([p, n]) => `${n} ${nomeDoProduto(p).toLowerCase()}`).join(' e ')}`) : () => o.aoEntregar(vaga),
      },
      'Entregar',
    );
    const trocar = el('button', { type: 'button', class: 'trocar', 'data-foco': `trocar${vaga}`, aoClicar: () => o.aoTrocar(vaga) }, 'Trocar');
    return el('div', { class: daVez ? 'pedido aberto' : 'pedido' }, itens, el('div', { class: 'pe-do-pedido' }, premio, trocar, entregar));
  });
  return moldura('Pedidos', o, ...linhas);
}

export function painelDoPaiol(o: OpcoesDoPainel): HTMLElement | null {
  const situacao = o.regras.situacaoDoPaiol(o.estado);
  const negocio = o.estado.negocio;
  if (!negocio || !situacao) return null;
  const noCesto = lista(o.estado.cesto).length > 0;
  const cabe = el(
    'div',
    { class: situacao.quaseCheio ? 'lotacao cheio' : 'lotacao' },
    el('span', {}, `No paiol: ${numero(situacao.usado)} de ${numero(situacao.cabe)}${situacao.quaseCheio ? ' · quase cheio' : ''}`),
    noCesto ? el('button', { type: 'button', class: 'preco', 'data-foco': 'guardar', id: 'guardar', aoClicar: o.aoGuardar }, 'Guardar o cesto') : null,
  );
  const dosPedidos = new Map<IdProduto, number>();
  for (const { naFila, itens } of o.regras.pedidos(o.estado, tempo(o))) if (naFila !== null) for (const i of itens) dosPedidos.set(i.produto, (dosPedidos.get(i.produto) ?? 0) + i.pede);
  const produtos = lista(negocio.paiol).map(([p, n]) =>
    linha(
      p === 'ovo' ? 'galinha' : p,
      `${nomeDoProduto(p)} · ${numero(n)}`,
      dosPedidos.has(p) ? (n >= dosPedidos.get(p)! ? `${numero(dosPedidos.get(p)!)} guardados para pedido` : `Juntando ${numero(dosPedidos.get(p)!)} para pedido`) : '',
      el('button', { type: 'button', class: 'preco', 'data-foco': `pegar-${p}`, 'data-pegar': p, 'aria-label': `Pegar ${nomeDoProduto(p).toLowerCase()} de volta para o cesto`, aoClicar: () => o.aoPegar(p) }, 'Pegar'),
    ),
  );
  const maior =
    situacao.precoDaMelhoria === null
      ? null
      : linha('paiol', 'Paiol maior', `Cabe mais coisa que os ${numero(situacao.cabe)} de agora`, botaoDePreco(situacao.precoDaMelhoria, 'Aumentar o paiol', o, o.aoMelhorarPaiol));
  return moldura('Paiol', o, cabe, ...produtos, ...(produtos.length ? [] : [el('p', { class: 'nada' }, 'Vazio. Depois de colher, toque no cesto, em cima, para guardar.')]), ...(maior ? [maior] : []));
}

/** Na Loja: o nível, e a licença para escolher. */
export function linhasDoNivel(o: OpcoesDoPainel): HTMLElement[] {
  const nivel = o.regras.situacaoDoNivel(o.estado);
  const oferta = o.regras.ofertaDeLicenca(o.estado);
  if (!nivel || !oferta) return [];
  const parte = nivel.proximo === null ? 1 : Math.min(1, (nivel.experiencia - nivel.desde) / (nivel.proximo - nivel.desde));
  const barra = el('div', { class: 'nivel' }, icone('estrela'), el('strong', {}, `Nível ${nivel.nivel}`), el('span', { class: 'trilho' }, el('i', { class: 'enchimento', style: `width:${Math.round(parte * 100)}%` })));
  const agora = tempoDeJogo(o.estado.relogio, o.hora());
  const ofertas = oferta.culturas.map((c) => {
    const l = linha(c, `Licença de ${NOME_DA_CULTURA[c].toLowerCase()}`, oferta.culturas.length > 1 ? 'Escolha uma das duas' : 'A última', botaoDePreco(oferta.preco, `Licença de ${NOME_DA_CULTURA[c].toLowerCase()}`, o, () => o.aoComprarLicenca(c)));
    // Antes de comprar: o que a semente vai custar, quanto demora e por quanto vende.
    l.querySelector('.ganho')!.append(fichaEmIcones(o.regras.fichaDaCultura(o.estado, c, agora)));
    return l;
  });
  if (oferta.bicho) {
    const bicho = oferta.bicho;
    const nome = bicho === 'abelha' ? 'abelhas' : bicho;
    const l = (linha(bicho, `Licença de ${nome}`, bicho === 'abelha' ? 'A horta rende mais e dá mel' : bicho === 'vaca' ? 'Dá leite e adubo' : 'Come o que sobra: trufa e adubo', botaoDePreco(oferta.precoDoBicho!, `Licença de ${nome}`, o, () => o.aoComprarLicencaDeBicho(bicho))));
    const produto = bicho === 'abelha' ? 'mel' : bicho === 'vaca' ? 'leite' : 'trufa';
    l.querySelector('.ganho')!.append(vendePor(nomeDoProduto(produto), o.regras.cotacao(o.estado, produto, agora)));
    ofertas.push(l);
  }
  if (ofertas.length === 0 && o.regras.culturasLiberadas(o.estado).length < TODAS_AS_CULTURAS.length && nivel.proximo !== null) {
    ofertas.push(el('p', { class: 'nada' }, `No nível ${nivel.nivel + 1} você escolhe uma cultura nova.`));
  }
  return [barra, ...ofertas];
}
