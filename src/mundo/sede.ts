import { Container, Text, type Sprite } from 'pixi.js';
import { DETALHES_DA_CASA, NIVEL_DO_CAMINHAO, NIVEL_DO_SOBRADO, direcaoDoPasso, paraMundo, type IdPredio, type NivelDaCasa, type NomeDaFigura, type Ponto, type SituacaoDaGalinha } from '../contratos';
import type { Figuras, PecaComSombra } from './figuras';
import { GALINHAS, ondeAnda } from './galinhas';
import { sprite, vestir } from './lote-no-mapa';
import { encher } from './relogios';

/**
 * A SEDE: casa virada para a horta, galinheiro, ninho, comedouro, galinhas e porteira na divisa. Os lugares são
 * em quadrados, contados do canto do lote da sede. A caminhonete é de `caminhonete.ts`.
 */
export const CASA: Ponto = { x: 2.2, y: 8 };
export const GALINHEIRO: Ponto = { x: 8.5, y: 3 };
export const NINHO: Ponto = { x: 7, y: 5 };
export const COMEDOURO: Ponto = { x: 9.5, y: 5.6 };
export const PORTEIRA: Ponto = { x: 12, y: 10 };
export const PAIOL: Ponto = { x: 2.8, y: 3 };
export const QUADRO: Ponto = { x: 11.2, y: 8.3 };
export const ALOJAMENTO: Ponto = { x: 5.7, y: 1.5 };
export const ESTERQUEIRA: Ponto = { x: 10.9, y: 1.4 };
/** Até o desenho próprio chegar, é o barraco antigo, menor. */
const DO_ALOJAMENTO = 0.7;

/** O paiol troca de tamanho a cada tantas melhorias. */
export const tamanhoDoPaiol = (nivel: number): 1 | 2 | 3 => (nivel < 10 ? 1 : nivel < 30 ? 2 : 3);

const CASAS = ['cenario/barraco', 'cenario/casinha', 'cenario/casaVaranda'] as const satisfies readonly NomeDaFigura[];
/** A chaminé das casas de dois andares é mais alta: quanto a fumaça sobe, em unidades do mundo. */
const FUMACA_A_MAIS = { sobrado: 83, casarao: 97 } as const;
/** Onde fica cada detalhe do nível 6 em diante, na ordem. O terceiro são as luzes do alpendre, no apoio da casa. */
export const LUGARES_DOS_DETALHES: readonly Ponto[] = [
  { x: 4.6, y: 11.5 }, { x: 8.7, y: 11.5 }, CASA, { x: 10.9, y: 6.4 }, { x: 2.4, y: 11.4 },
  { x: 10.4, y: 11.4 }, { x: 6.6, y: 8.6 }, { x: 11.2, y: 4.4 }, { x: 9.4, y: 8.7 }, { x: 11.4, y: 8.9 },
];
/** A cor do detalhe `i` com a casa neste nível: `null` enquanto não chegou. */
export function corDoDetalhe(casa: NivelDaCasa, i: number): 0 | 1 | 2 | null {
  const depois = casa - NIVEL_DO_CAMINHAO - 1 - i;
  return depois < 0 ? null : ((Math.floor(depois / DETALHES_DA_CASA) % 3) as 0 | 1 | 2);
}

/** O que a fazenda diz sobre a sede agora. */
export interface VidaNaSede {
  readonly casa: NivelDaCasa;
  readonly arrumado: boolean;
  /** Uma por galinha, na ordem do estado. */
  readonly galinhas: readonly (SituacaoDaGalinha | 'comendo')[];
  /** Todas, inclusive as que não se desenham. */
  readonly total?: number;
  readonly ovos: number;
  /** Quantas vezes o alojamento foi feito; zero, não há. */
  readonly alojamento?: number;
  /** Há lugar de bicho: aparece a esterqueira. */
  readonly esterqueira?: boolean;
  /** As folhas dos bichos já chegaram. */
  readonly folhaNova?: boolean;
  /** A folha da casa grande já chegou. */
  readonly folhaGrande?: boolean;
  /** Tamanho do paiol; `null` antes de os pedidos abrirem (e aí também não há quadro). */
  readonly paiol: 1 | 2 | 3 | null;
  /** Prédios que o jogador levou para outro lugar: quem desenha é `predios.ts`. */
  readonly fora?: readonly IdPredio[];
}

/** Como está cada prédio que pode mudar de lugar; `null` se ainda não existe (ou o desenho não chegou). */
export function pecaDoPredio(figuras: Figuras, vida: VidaNaSede, predio: IdPredio): PecaComSombra | null {
  if (predio === 'paiol') return vida.paiol ? figuras.peca(`cenario/paiol${vida.paiol}`) : null;
  if (predio === 'esterqueira') return vida.esterqueira ? figuras.enfeite('cenario/esterqueira') : null;
  if (!vida.alojamento) return null;
  const barraco = figuras.peca('cenario/barraco');
  return figuras.enfeite('cenario/alojamento') ?? { ...barraco, escala: barraco.escala * DO_ALOJAMENTO, ...(barraco.sombra && { sombra: { ...barraco.sombra, escala: barraco.sombra.escala * DO_ALOJAMENTO } }) };
}

export type Construcao = 'casa' | 'galinheiro' | 'paiol' | 'quadro' | 'alojamento' | 'esterqueira' | `detalhe${number}`;

export interface SedeNoMapa {
  /** Troca casa, galinheiro, ninho e comedouro pelo que a fazenda diz. Devolve se mudou alguma coisa. */
  mostrar(vida: VidaNaSede): boolean;
  /** Fumaça e galinhas no instante `ms`. Conta pura: não depende de quando foi chamado antes. */
  mexer(ms: number): void;
  /** Os desenhos de uma construção, para a obra mexer neles. */
  construcao(qual: Construcao): { readonly corpo: Sprite; readonly sombra: Sprite };
  /** A galinha `i` sai pela porta do galinheiro e vai para o lugar dela; `k` vai de 0 a 1, e `null` acaba. */
  chegar(i: number, k: number | null): void;
  readonly ninho: Sprite;
  /** Quanto já andou o ovo de cada galinha e o pedido que está para chegar; `null` sem o que contar. */
  medir(ovos: readonly (number | null)[], pedido: number | null): boolean;
}

/** A porta do galinheiro, e a parte da chegada em que a galinha ainda está lá dentro. */
const PORTA: Ponto = { x: GALINHEIRO.x - 0.2, y: GALINHEIRO.y + 1.3 };
const LA_DENTRO = 0.4;
const DESVIO: Ponto = { x: 8.2, y: 6.2 };
/** Quanto o balão de "Arrumar" fica acima do pé do galinheiro. */
export const ALTURA_DO_CONSERTO = 170;

export function montarSede(
  figuras: Figuras,
  sombras: Container,
  por: (fundo: number, coisa: Container) => void,
  alerta: Container,
  relogios: Container,
): SedeNoMapa {
  const nada = figuras.miudeza('vazio');
  /** Um lugar fixo cuja figura troca. */
  const lugar = (em: Ponto) => {
    const p = paraMundo(em);
    const corpo = sprite(nada, p);
    const sombra = sprite(nada, p);
    por(em.x + em.y, corpo);
    sombras.addChild(sombra);
    const vestirLugar = (peca: PecaComSombra) => {
      vestir(corpo, peca);
      vestir(sombra, peca.sombra ?? nada);
    };
    return Object.assign(vestirLugar, { corpo, sombra });
  };
  const casa = lugar(CASA);
  const galinheiro = lugar(GALINHEIRO);
  const ninho = lugar(NINHO);
  const comedouro = lugar(COMEDOURO);
  const paiol = lugar(PAIOL);
  const quadro = lugar(QUADRO);
  const alojamento = lugar(ALOJAMENTO);
  const esterqueira = lugar(ESTERQUEIRA);
  const detalhes = LUGARES_DOS_DETALHES.map(lugar);
  // As luzes ficam na frente do casarão, e não atrás dele.
  detalhes[2]!.corpo.zIndex = CASA.x + CASA.y + 0.02;
  const construcoes = { casa, galinheiro, paiol, quadro, alojamento, esterqueira };
  /** Um prédio só: o número diz quantas vezes cresceu. */
  const quantosAlojamentos = new Text({ text: '', style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 30, fontWeight: '700', fill: '#4a342a', stroke: { color: '#fbf5e8', width: 8, join: 'round' } } });
  quantosAlojamentos.anchor.set(0.5, 1);
  quantosAlojamentos.position.copyFrom(paraMundo(ALOJAMENTO));
  quantosAlojamentos.y -= 120;
  por(ALOJAMENTO.x + ALOJAMENTO.y + 3, quantosAlojamentos);
  /** Quantas galinhas há, quando não cabem todas no desenho. */
  const total = new Text({ text: '', style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 34, fontWeight: '700', fill: '#4a342a', stroke: { color: '#fbf5e8', width: 9, join: 'round' } } });
  total.anchor.set(0.5, 1);
  total.position.copyFrom(paraMundo(GALINHEIRO));
  total.y -= 150;
  total.visible = false;
  por(GALINHEIRO.x + GALINHEIRO.y + 3, total);
  const fumaca = sprite(figuras.peca('cenario/fumaca'), paraMundo(CASA));
  por(CASA.x + CASA.y + 0.01, fumaca);

  const porteira = figuras.peca('cenario/porteira');
  por(PORTEIRA.x + PORTEIRA.y, sprite(porteira, paraMundo(PORTEIRA)));
  if (porteira.sombra) sombras.addChild(sprite(porteira.sombra, paraMundo(PORTEIRA)));

  const aviso = (nome: 'arrumar' | 'ovoPronto', em: Ponto, alto: number) => {
    const p = paraMundo(em);
    const novo = sprite(figuras.miudeza(nome), { x: p.x, y: p.y - alto });
    novo.visible = false;
    alerta.addChild(novo);
    return novo;
  };
  const conserto = aviso('arrumar', GALINHEIRO, ALTURA_DO_CONSERTO);
  const ovoNoNinho = aviso('ovoPronto', NINHO, 44);

  const galinhas = Array.from({ length: GALINHAS }, (_, i) => {
    const corpo = sprite(nada, { x: 0, y: 0 });
    const sombra: Sprite = sprite(nada, { x: 0, y: 0 });
    por(CASA.x + CASA.y + 1 + i / 100, corpo);
    sombras.addChild(sombra);
    return { corpo, sombra };
  });

  const anel = () => {
    const novo = sprite(nada, { x: 0, y: 0 });
    novo.visible = false;
    relogios.addChild(novo);
    return novo;
  };
  const aneisDosOvos = galinhas.map(anel);
  const anelDoPedido = anel();
  anelDoPedido.position.copyFrom(paraMundo(QUADRO));
  anelDoPedido.y -= 135;

  let vida: VidaNaSede | null = null;
  let quando = 0;
  const chegando = new Map<number, number>();
  const mexer = (ms: number): void => {
    quando = ms;
    vestir(fumaca, figuras.peca('cenario/fumaca', { ms }));
    galinhas.forEach(({ corpo, sombra }, i) => {
      const situacao = vida?.galinhas[i];
      corpo.visible = sombra.visible = situacao !== undefined;
      if (!situacao) return;
      let { lugar: onde, sequencia, anda } = ondeAnda(i, ms, situacao);
      const k = chegando.get(i);
      if (k !== undefined) {
        corpo.visible = sombra.visible = k >= LA_DENTRO;
        const u = Math.max(0, (k - LA_DENTRO) / (1 - LA_DENTRO));
        // Passa entre o ninho e o cocho, e só então vai para o lugar dela.
        const [de, ate, v] = u < 0.5 ? [PORTA, DESVIO, u * 2] : [DESVIO, onde, u * 2 - 1];
        anda = { x: ate.x - de.x, y: ate.y - de.y };
        onde = { x: de.x + anda.x * v, y: de.y + anda.y * v };
        sequencia = 'andando';
      }
      corpo.zIndex = onde.x + onde.y;
      const peca = figuras.peca('movel/galinha', { ms, sequencia, direcao: direcaoDoPasso(anda.x, anda.y) });
      const p = paraMundo(onde);
      vestir(corpo, peca);
      corpo.position.set(p.x, p.y);
      aneisDosOvos[i]!.position.set(p.x, p.y - 62);
      vestir(sombra, peca.sombra ?? nada);
      sombra.position.set(p.x, p.y);
    });
  };

  let chave = '';
  return {
    mostrar(nova) {
      const agora = JSON.stringify(nova);
      if (agora === chave) return false;
      chave = agora;
      vida = nova;
      const alta = nova.casa < NIVEL_DO_SOBRADO || !nova.folhaGrande ? null : nova.casa === NIVEL_DO_SOBRADO ? 'sobrado' : 'casarao';
      casa((alta && figuras.enfeite(`cenario/${alta}`)) || figuras.peca(CASAS[Math.min(3, nova.casa) - 1]!));
      fumaca.position.y = paraMundo(CASA).y - (alta ? FUMACA_A_MAIS[alta] : 0);
      detalhes.forEach((detalhe, i) => {
        const cor = nova.folhaGrande ? corDoDetalhe(nova.casa, i) : null;
        const peca = cor === null ? null : figuras.enfeite(`cenario/detalhe${i + 1}` as NomeDaFigura, { variacao: cor / 3 + 0.01 });
        detalhe(peca ?? { ...nada, sombra: null, sobre: [] });
      });
      galinheiro(figuras.peca(nova.arrumado ? 'cenario/galinheiro' : 'cenario/galinheiroVelho'));
      ninho(figuras.peca(`cenario/ninho${Math.min(3, nova.ovos) as 0 | 1 | 2 | 3}`));
      comedouro(figuras.peca(nova.galinhas.includes('comendo') ? 'cenario/comedouroCheio' : 'cenario/comedouroVazio'));
      const vazio = { ...nada, sombra: null, sobre: [] };
      const aqui = (predio: IdPredio) => (nova.fora?.includes(predio) ? null : pecaDoPredio(figuras, nova, predio)) ?? vazio;
      paiol(aqui('paiol'));
      quadro(nova.paiol ? figuras.peca('cenario/quadro') : vazio);
      alojamento(aqui('alojamento'));
      esterqueira(aqui('esterqueira'));
      quantosAlojamentos.visible = (nova.alojamento ?? 0) > 1 && !nova.fora?.includes('alojamento');
      if (quantosAlojamentos.visible) quantosAlojamentos.text = `x${nova.alojamento}`;
      const quantas = nova.total ?? nova.galinhas.length;
      total.visible = quantas > GALINHAS;
      if (total.visible) total.text = `${quantas} galinhas`;
      conserto.visible = !nova.arrumado;
      ovoNoNinho.visible = nova.ovos > 0;
      mexer(quando);
      return true;
    },
    mexer,
    construcao: (qual) => (qual.startsWith('detalhe') ? detalhes[Number(qual.slice(7))]! : construcoes[qual as keyof typeof construcoes]),
    ninho: ninho.corpo,
    medir(ovos, pedido) {
      let mudou = encher(figuras, anelDoPedido, pedido);
      aneisDosOvos.forEach((a, i) => (mudou = encher(figuras, a, ovos[i] ?? null) || mudou));
      return mudou;
    },
    chegar(i, k) {
      if (k === null) chegando.delete(i);
      else chegando.set(i, k);
      if (!fumaca.destroyed) mexer(quando + 16);
    },
  };
}

/**
 * O chão de cada quadrado da sede. A estrada entra pela porteira e passa na frente da casa; dela sai um
 * ramo até a horta, que é por onde a colheita chega à caminhonete.
 */
export function chaoDaSede(coluna: number, linha: number): 'terra/limpo' | 'terra/estradaX' | 'terra/estradaY' {
  if (coluna >= 1 && (linha === 9 || linha === 10)) return 'terra/estradaX';
  if (linha === 11 && (coluna === 4 || coluna === 5)) return 'terra/estradaY';
  return 'terra/limpo';
}
