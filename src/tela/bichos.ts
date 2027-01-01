import {
  LADO_DO_LOTE,
  LADO_DO_QUARTO,
  quadradoDoQuarto,
  TODAS_AS_CULTURAS,
  tempoDeJogo,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type IdCriacao,
  type IdFabrica,
  type IdLugar,
  type IdObra,
  LADO_DA_OBRA,
  type Jogo,
  type Mundo,
  type PreviaDeBicho,
  type Regras,
  PREDIOS,
  type IdPredio,
} from '../contratos';
import { ALCANCE_DA_ABELHA, COMIDA, CRIACAO, RESERVAS, VENDA_DOS_BICHOS } from '../dados';
import { botaoDePreco, linha, moldura, type OpcoesDoPainel } from './compras';
import { el } from './elementos';
import { vendePor } from './ficha';
import { icone, type NomeDoIcone } from './icones';
import { eFabrica } from './industria';
import { ARTIGO_DA_OBRA, NOME_DA_OBRA, dependeDoLugar, eObra, motivoDoAproveito, porcento } from './natureza';
import { NOME_DA_CULTURA, NOME_DA_FABRICA, duracao, numero } from './textos';

/**
 * BICHOS (Etapa 4)
 *
 * A aba Bichos das melhorias, o painel de cada lugar, a escolha de onde pôr e, no Regador, água ou adubo.
 */
export type Posto = IdLugar | 'colmeia';
/** O que se põe no mapa tocando: dos bichos, uma fábrica, um prédio ou uma obra de água e energia. */
export type Posta = Posto | IdFabrica | IdPredio | IdObra;
export const ePredio = (o: string): o is IdPredio => (PREDIOS as readonly string[]).includes(o);
export const NOME_DO_PREDIO: Readonly<Record<IdPredio, string>> = { paiol: 'Paiol', alojamento: 'Alojamento', esterqueira: 'Esterqueira' };
/** O que ocupa 3 x 3 e pode ir por cima da planta. */
const eDeTres = (o: Posta): o is IdFabrica | IdPredio => eFabrica(o) || ePredio(o);

export const NOME_DO_LUGAR: Readonly<Record<Posto, string>> = { curral: 'Curral', chiqueiro: 'Chiqueiro', colmeia: 'Caixa de abelha' };
const DESENHO: Readonly<Record<Posto, NomeDoIcone>> = { curral: 'vaca', chiqueiro: 'porco', colmeia: 'abelha' };
const CRIADO: Readonly<Record<IdLugar, IdCriacao>> = { curral: 'vaca', chiqueiro: 'porco' };
const NOMES: Readonly<Record<IdCriacao, readonly [string, string]>> = { vaca: ['vaca', 'vacas'], porco: ['porco', 'porcos'] };

/** O canto de cima do quarto (6 x 6) em que o quadrado está, e o nome dele. */
export function quartoDe({ x, y }: EnderecoQuadrado): { canto: EnderecoQuadrado; chave: ChaveQuarto } {
  const lote = { x: Math.floor(x / LADO_DO_LOTE), y: Math.floor(y / LADO_DO_LOTE) };
  const [i, j] = [x - lote.x * LADO_DO_LOTE >= LADO_DO_QUARTO ? 1 : 0, y - lote.y * LADO_DO_LOTE >= LADO_DO_QUARTO ? 1 : 0];
  return { canto: { x: lote.x * LADO_DO_LOTE + i * LADO_DO_QUARTO, y: lote.y * LADO_DO_LOTE + j * LADO_DO_QUARTO }, chave: `${lote.x},${lote.y}:${i + j * 2}` as ChaveQuarto };
}

const NOME_DO_PRODUTO = { leite: 'Leite', trufa: 'Trufa', mel: 'Mel' } as const;
const forte = (rotulo: string, foco: string, aoClicar: () => void) => el('button', { type: 'button', class: 'forte', id: foco, 'data-foco': foco, aoClicar }, rotulo);

/** O que já é seu (cuidar) e o que há para comprar. */
export interface LinhasSeparadas {
  readonly cuidar: HTMLElement[];
  readonly comprar: HTMLElement[];
}

export function linhasDosBichos(o: OpcoesDoPainel): LinhasSeparadas {
  const b = o.estado.bichos;
  const situacao = o.regras.situacaoDosBichos(o.estado, tempoDeJogo(o.estado.relogio, o.hora()));
  const cuidar: HTMLElement[] = [];
  const comprar: HTMLElement[] = [];
  if (!b || !situacao) return { cuidar, comprar };
  /** A linha de um lugar diz por quanto vende o que sai dele. */
  const comPreco = (l: HTMLElement, produto: 'leite' | 'trufa' | 'mel'): HTMLElement => {
    l.querySelector('.ganho')!.append(vendePor(NOME_DO_PRODUTO[produto], o.regras.cotacao(o.estado, produto, tempoDeJogo(o.estado.relogio, o.hora()))));
    return l;
  };
  for (const lugar of ['curral', 'chiqueiro'] as const) {
    const bicho = CRIADO[lugar];
    const quarto = b.lugares[lugar];
    const preco = situacao.precoDoLugar[lugar];
    if (quarto) {
      const n = bicho === 'vaca' ? b.vacas.length : b.porcos.length;
      cuidar.push(comPreco(linha(DESENHO[lugar], `${NOME_DO_LUGAR[lugar]} · ${n} ${NOMES[bicho][n === 1 ? 0 : 1]}`, resumoDoLugar(o, lugar), forte('Cuidar', `cuidar-${lugar}`, () => o.aoCuidar(lugar))), CRIACAO[bicho].da));
      // Os outros ficam na lista também, para achar no mapa, mudar de lugar ou vender.
      (b.mais ?? []).filter((m) => m.lugar === lugar).forEach((m, i) => {
        const nome = `${NOME_DO_LUGAR[lugar]} ${i + 2}`;
        cuidar.push(linha(DESENHO[lugar], nome, `Os ${bicho === 'vaca' ? 'animais' : 'porcos'} se dividem entre os lugares`, forte('Ver', `cuidar-${lugar}-${i + 2}`, () => o.aoCuidar(lugar, quadradoDoQuarto(m.quarto, 0)))));
      });
    } else if (preco !== null) {
      comprar.push(comPreco(linha(DESENHO[lugar], `${NOME_DO_LUGAR[lugar]} com ${lugar === 'curral' ? 'uma vaca' : 'um porco'}`, 'Ocupa um pedaço de 36 quadrados', botaoDePreco(preco, `Pôr ${NOME_DO_LUGAR[lugar].toLowerCase()}`, o, () => o.aoPor(lugar))), CRIACAO[bicho].da));
    }
  }
  b.colmeias.forEach((q, i) => cuidar.push(linha('abelha', `Caixa de abelha ${i + 1}`, b.pronto.mel ? `${numero(b.pronto.mel)} de mel esperando` : 'A horta em volta rende mais', forte('Cuidar', `cuidar-colmeia-${i}`, () => o.aoCuidar('colmeia', q)))));
  if (situacao.precoDaColmeia !== null) {
    comprar.push(comPreco(linha('abelha', b.colmeias.length ? 'Mais uma caixa de abelha' : 'Caixa de abelha', 'Flores perto dão mel e colhem mais', botaoDePreco(situacao.precoDaColmeia, 'Pôr caixa de abelha', o, () => o.aoPor('colmeia'))), 'mel'));
  }
  return { cuidar, comprar };
}

function resumoDoLugar(o: OpcoesDoPainel, lugar: IdLugar): string {
  const b = o.estado.bichos!;
  const bicho = CRIADO[lugar];
  const produto = CRIACAO[bicho].da;
  if (b.pronto[produto]) return `${numero(b.pronto[produto])} de ${produto} esperando`;
  if (b.reserva[bicho] === null) return 'Sem ração: escolha quanto pode comer';
  return (bicho === 'vaca' ? b.vacas : b.porcos).some((x) => x.comeu !== null) ? 'Comendo e produzindo' : 'Com fome: falta comida no paiol';
}

export function painelDoBicho(posto: Posto, quadrado: EnderecoQuadrado, o: OpcoesDoPainel): HTMLElement | null {
  const b = o.estado.bichos;
  const agora = tempoDeJogo(o.estado.relogio, o.hora());
  const situacao = o.regras.situacaoDosBichos(o.estado, agora);
  if (!b || !situacao) return null;

  const recolher = (produto: 'leite' | 'trufa' | 'mel') =>
    b.pronto[produto] ? linha(produto, `${numero(b.pronto[produto])} de ${produto}`, `Vale ${numero(b.pronto[produto] * VENDA_DOS_BICHOS[produto])} moedas`, forte('Recolher', 'recolher', o.aoRecolher)) : null;
  const mudar = (qual?: number) =>
    el(
      'div',
      { class: 'dupla' },
      el('button', { type: 'button', class: 'trocar', id: 'mudar-lugar', 'data-foco': 'mudar', aoClicar: () => o.aoPor(posto, qual) }, 'Mudar de lugar'),
      el('button', { type: 'button', class: 'trocar', id: 'vender-lugar', 'data-foco': 'vender-lugar', aoClicar: () => o.aoVenderLugar(posto, qual) }, 'Vender pela metade'),
    );

  if (posto === 'colmeia') {
    const i = b.colmeias.findIndex((c) => c.x === quadrado.x && c.y === quadrado.y);
    if (i < 0) return null;
    return moldura(
      'Caixa de abelha',
      o,
      ...[recolher('mel')].filter((x) => x !== null),
      el('p', { class: 'fazendo', id: 'flores' }, o.regras.avisosDosBichos(o.estado).some((a) => a.o === 'colmeia' && a.quadrado.x === quadrado.x && a.quadrado.y === quadrado.y)
        ? `Sem flor por perto: plante morango, abóbora, feijão ou tomate até ${ALCANCE_DA_ABELHA} quadrados.`
        : `Morango, abóbora, feijão e tomate até ${ALCANCE_DA_ABELHA} quadrados rendem um quarto a mais e dão mel.`),
      vendePor('Mel', o.regras.cotacao(o.estado, 'mel', tempoDeJogo(o.estado.relogio, o.hora()))),
      mudar(i),
    );
  }

  if (!b.lugares[posto]) return null;
  /** Qual dos outros é este, em `bichos.mais`; -1 é o primeiro. */
  const outro = (b.mais ?? []).findIndex((m) => m.lugar === posto && quadradoDoQuarto(m.quarto, 0).x === quadrado.x && quadradoDoQuarto(m.quarto, 0).y === quadrado.y);
  const nome = outro < 0 ? NOME_DO_LUGAR[posto] : `${NOME_DO_LUGAR[posto]} ${b.mais!.slice(0, outro + 1).filter((m) => m.lugar === posto).length + 1}`;
  const bicho = CRIADO[posto];
  const { come, da, segundos } = CRIACAO[bicho];
  const lista = bicho === 'vaca' ? b.vacas : b.porcos;
  const comendo = lista.flatMap((x) => (x.comeu === null ? [] : [x.comeu + segundos * 1000 - agora]));
  const fome = lista.length - comendo.length;
  const quanto = [
    comendo.length ? `${comendo.length} produzindo${Math.min(...comendo) > 0 ? `: ${da} em ${duracao(Math.min(...comendo))}` : ''}` : '',
    fome ? `${fome} com fome` : '',
  ].filter(Boolean);
  const comida = COMIDA[bicho].map((c) => NOME_DA_CULTURA[c].toLowerCase()).join(' ou ') + (bicho === 'porco' ? ' (ou o que sobrar)' : '');
  const falta = o.regras.avisosDosBichos(o.estado).some((a) => a.o === posto && a.motivo === 'falta');
  const paiol = o.estado.negocio?.paiol ?? {};
  const outros = bicho === 'porco' ? TODAS_AS_CULTURAS.filter((c) => !COMIDA.porco.includes(c)).reduce((s, c) => s + (paiol[c] ?? 0), 0) : 0;
  const estoque = [...COMIDA[bicho].map((c) => `${NOME_DA_CULTURA[c].toLowerCase()} ${numero(paiol[c] ?? 0)}`), ...(bicho === 'porco' ? [`outras sobras ${numero(outros)}`] : [])].join(' · ');
  const cotacaoDoProduto = vendePor(NOME_DO_PRODUTO[da], o.regras.cotacao(o.estado, da, tempoDeJogo(o.estado.relogio, o.hora())));
  const come_e_da = el('p', { class: 'fazendo', id: 'come-e-da' }, `Come ${come} de ${comida} e dá 1 ${da} em ${duracao(segundos * 1000)}.`);
  const reserva = b.reserva[bicho];
  const escolha = (valor: number | null, nome: string) =>
    el('button', { type: 'button', class: 'escolha', 'data-reserva': String(valor), 'data-foco': `reserva ${valor}`, 'aria-pressed': String(reserva === valor), aoClicar: () => o.aoReservar(bicho, valor) }, el('span', {}, nome));
  const preco = situacao.precoDoBicho[bicho];
  // Sem resposta ainda: a pergunta vem na frente de tudo, com botões grandes.
  const resposta = (valor: number, nome: string, classe: string) =>
    el('button', { type: 'button', class: classe, 'data-reserva': String(valor), 'data-foco': `reserva ${valor}`, aoClicar: () => o.aoReservar(bicho, valor) }, nome);
  const pergunta = [
    el('h3', { class: 'pergunta' }, `O que ${bicho === 'vaca' ? 'a vaca' : 'o porco'} pode comer do paiol?`),
    el('p', { class: 'salario', id: 'estoque' }, `No paiol: ${estoque}`),
    el(
      'div',
      { class: 'respostas', role: 'group', 'aria-label': 'Ração' },
      resposta(20, 'Comer, deixando 20 guardados', 'forte resposta'),
      resposta(0, 'Comer tudo o que houver', 'trocar resposta'),
      resposta(50, 'Comer, deixando 50 guardados', 'trocar resposta'),
      // Não escolher também pode: é só fechar o painel.
    ),
  ];
  return moldura(
    nome,
    o,
    ...[recolher(da as 'leite' | 'trufa')].filter((x) => x !== null),
    ...(reserva === null
      ? [...pergunta, come_e_da, cotacaoDoProduto]
      : [
          el('p', { class: 'fazendo' }, falta ? `Falta ${comida} no paiol.` : quanto.join(' · ')),
          come_e_da,
          cotacaoDoProduto,
          el('p', { class: 'salario', id: 'estoque' }, `No paiol: ${estoque}. Deixe sempre guardado:`),
          el('div', { class: 'escolhas', role: 'group', 'aria-label': 'Ração' }, escolha(null, 'Não comer'), ...RESERVAS.map((r) => escolha(r, r === 0 ? 'Nada' : String(r)))),
        ]),
    preco === null
      ? linha(DESENHO[posto], `Mais ${NOMES[bicho][0]}`, 'O lugar está cheio', el('span', { class: 'completo' }, 'Pronto'))
      : linha(DESENHO[posto], bicho === 'vaca' ? 'Mais uma vaca' : 'Mais um porco', `Mora no ${NOME_DO_LUGAR[posto].toLowerCase()}`, botaoDePreco(preco, `Comprar ${NOMES[bicho][0]}`, o, () => o.aoComprarBicho(bicho))),
    el('p', { class: 'salario' }, situacao.adubo || situacao.esterco ? `Adubo pronto: ${numero(situacao.adubo)}${situacao.esterco ? ` · curtindo: ${numero(situacao.esterco)}` : ''}. Use no Regador.` : 'O esterco vai para a esterqueira e vira adubo.'),
    mudar(outro < 0 ? undefined : outro),
  );
}

export interface Colocacao {
  readonly cartao: HTMLElement;
  readonly ativa: boolean;
  /** `sugerido`: já mostra a prévia ali (o canto), para quem veio do mapa colorido. */
  comecar(o: Posta, qual?: number | 'outro', sugerido?: EnderecoQuadrado): void;
  /** O toque no mapa, enquanto se escolhe. */
  tocar(quadrado: EnderecoQuadrado): void;
  parar(): void;
}

/** Escolher o lugar: um toque mostra a prévia, "Pôr aqui" confirma. */
export function criarColocacao(c: { jogo: Jogo; regras: Regras; mundo: Mundo; hora: () => number; aoPor(o: Posta, quadrado: EnderecoQuadrado, qual?: number | 'outro'): void; aoMudar(): void }): Colocacao {
  const texto = el('p', {});
  const confirmar = el('button', { type: 'button', class: 'forte', id: 'por-aqui', aoClicar: () => por() }, 'Pôr aqui');
  const cancelar = el('button', { type: 'button', class: 'pular', id: 'cancelar-lugar', aoClicar: () => parar() }, 'Cancelar');
  const cartao = el('div', { class: 'tutorial novidade papel', id: 'colocando', role: 'status' }, texto, el('div', {}, cancelar, confirmar));
  cartao.hidden = true;
  let posto: { o: Posta; qual?: number | 'outro' } | null = null;
  let escolhido: PreviaDeBicho | null = null;

  function parar(): void {
    if (!posto) return;
    posto = escolhido = null;
    cartao.hidden = true;
    c.mundo.previa(null);
    c.aoMudar();
  }

  function por(): void {
    if (!posto || !escolhido?.serve) return;
    const { o, qual } = posto;
    const { quadrado } = escolhido;
    parar();
    c.aoPor(o, quadrado, qual);
  }

  return {
    cartao,
    get ativa() {
      return posto !== null;
    },
    comecar(o, qual, sugerido) {
      parar();
      posto = { o, ...(qual !== undefined && { qual }) };
      texto.textContent = eObra(o) ? comoPorObra(o, qual) : eDeTres(o) ? `Toque onde quer: ${(ePredio(o) ? NOME_DO_PREDIO[o] : NOME_DA_FABRICA[o]).toLowerCase()}. Ocupa 3 x 3; planta sai, com a semente de volta.` : `Toque onde quer ${o === 'colmeia' ? 'a caixa de abelha. Em amarelo, até onde as abelhas vão.' : `o ${NOME_DO_LUGAR[o].toLowerCase()}. Ocupa 6 x 6; planta sai, com a semente de volta.`}`;
      confirmar.disabled = true;
      cartao.hidden = false;
      c.aoMudar();
      if (sugerido) this.tocar(sugerido);
    },
    tocar(quadrado) {
      if (!posto) return;
      cartao.classList.toggle('obra', eObra(posto.o));
      if (eObra(posto.o)) {
        const obra = posto.o;
        const id = typeof posto.qual === 'number' ? posto.qual : undefined;
        const previa = c.regras.previaDaObra(c.jogo.estado, obra, quadrado, id);
        escolhido = { o: obra, quadrado, serve: previa.pode, ...(id !== undefined && { qual: id }) };
        let frase = 'Aqui serve. Confirme ou toque em outro lugar.';
        if (!previa.pode) frase = `Aqui não dá: precisa de ${LADO_DA_OBRA[obra] === 2 ? '2 x 2' : 'um quadrado'} de terra sua, sem estrada nem construção.`;
        else if (obra === 'irrigador') frase = `Molha ${numero(previa.alcanca.length)} canteiros${previa.repetidos ? `, ${numero(previa.repetidos)} já molhados` : ''}.`;
        else if (dependeDoLugar(obra)) frase = previa.aproveita >= 1 ? 'Aproveita 100%. Confirme ou toque em outro lugar.' : `Aproveita ${porcento(previa.aproveita)}: ${motivoDoAproveito(c.regras, c.jogo.estado, obra, quadrado, id)}.`;
        texto.textContent = frase;
        confirmar.disabled = !previa.pode;
        c.mundo.previa(escolhido);
        return;
      }
      if (eDeTres(posto.o)) {
        // O dedo marca o meio dela.
        const canto = { x: quadrado.x - 1, y: quadrado.y - 1 };
        const serve = ePredio(posto.o) ? c.regras.podePredio(c.jogo.estado, posto.o, canto) : c.regras.podeFabrica(c.jogo.estado, posto.o, canto);
        escolhido = { o: posto.o, quadrado: canto, serve };
        texto.textContent = serve ? 'Aqui serve. Confirme ou toque em outro lugar.' : 'Aqui não dá: precisa de 3 x 3 de terra sua, sem estrada, bicho nem árvore.';
        confirmar.disabled = !serve;
        c.mundo.previa(escolhido);
        return;
      }
      const em = posto.o === 'colmeia' ? quadrado : quartoDe(quadrado).canto;
      escolhido = { o: posto.o, quadrado: em, serve: c.regras.serveParaBicho(c.jogo.estado, posto.o, quadrado, posto.qual) };
      texto.textContent = escolhido.serve ? 'Aqui serve. Confirme ou toque em outro lugar.' : posto.o === 'colmeia' ? 'Aqui não dá: precisa de um quadrado limpo, sem planta.' : 'Aqui não dá: precisa de um pedaço inteiro seu, sem estrada, árvore nem outra construção.';
      confirmar.disabled = !escolhido.serve;
      c.mundo.previa(escolhido);
    },
    parar,
  };
}

function comoPorObra(o: IdObra, qual: number | 'outro' | undefined): string {
  const nome = `${ARTIGO_DA_OBRA[o]} ${NOME_DA_OBRA[o].toLowerCase()}`;
  const ocupa = LADO_DA_OBRA[o] === 2 ? 'Ocupa 2 x 2; planta sai, com a semente de volta.' : 'Planta sai, com a semente de volta.';
  return `Toque onde quer ${nome}.${typeof qual === 'number' ? ' Mudar é de graça.' : ''} ${o === 'irrigador' ? 'Em azul, o que ele molha.' : ocupa}`;
}

/** No Regador, quando há esterco ou adubo: água ou adubo, como a Semente escolhe a cultura. */
export function criarRegas(c: { jogo: Jogo; regras: Regras; hora: () => number; aoEscolher(adubo: boolean): void }) {
  const cartao = (id: string, desenho: NomeDoIcone, nome: string, adubo: boolean) => {
    const conta = el('small', {});
    return { conta, botao: el('button', { type: 'button', class: 'cartao', id, aoClicar: () => c.aoEscolher(adubo) }, icone(desenho), el('strong', {}, nome), conta) };
  };
  const agua = cartao('regar-agua', 'regador', 'Água', false);
  const adubo = cartao('regar-adubo', 'adubo', 'Adubo', true);
  const barra = el('div', { class: 'sementes papel', id: 'regas', role: 'group', 'aria-label': 'Água ou adubo' }, agua.botao, adubo.botao);
  barra.hidden = true;
  return {
    barra,
    mostrar(aberta: boolean, comAdubo: boolean): void {
      const s = c.regras.situacaoDosBichos(c.jogo.estado, tempoDeJogo(c.jogo.estado.relogio, c.hora()));
      barra.hidden = !aberta || !s || !(s.adubo || s.esterco || comAdubo);
      if (!s) return;
      agua.conta.textContent = 'cresce mais rápido';
      adubo.conta.textContent = s.adubo ? `${numero(s.adubo)} · rende o dobro` : 'curtindo…';
      agua.botao.setAttribute('aria-pressed', String(!comAdubo));
      adubo.botao.setAttribute('aria-pressed', String(comAdubo));
    },
  };
}

