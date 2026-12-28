import { Container, Text, type Sprite } from 'pixi.js';
import { DETALHES_DA_CASA, NIVEL_DO_CAMINHAO, NIVEL_DO_SOBRADO, direcaoDoPasso, paraMundo, type IdPredio, type NivelDaCasa, type NomeDaFigura, type Ponto, type SituacaoDaGalinha } from '../contratos';
import { DO_GALINHEIRO, GUARDA_DA_CASINHA, GUARDA_DO_DETALHE, GUARDA_DO_PAIOL, GUARDA_DO_QUADRO, aqui, quantasCasinhas, type Enfeite } from './arrumacao';
import type { Figuras, PecaComSombra } from './figuras';
import { GALINHAS, ondeAnda } from './galinhas';
import { sprite, vestir } from './lote-no-mapa';
import { encher } from './relogios';

/**
 * A SEDE: tudo o que fica no quintal da casa, galinhas e porteira. Onde cada coisa fica está em `arrumacao.ts`, em
 * quadrados contados do canto do lote da sede. Tudo entra na camada deste lote, mesmo o que está no chão dos vizinhos,
 * para um tapar o outro na ordem certa. A caminhonete é de `caminhonete.ts`.
 */
export const PORTEIRA: Ponto = { x: 18, y: 10 };
const perto = (a: Ponto, b: Ponto): Ponto => ({ x: a.x + b.x, y: a.y + b.y });
export const ninho = (): Ponto => perto(aqui.galinheiro, DO_GALINHEIRO.ninho);
export const comedouro = (): Ponto => perto(aqui.galinheiro, DO_GALINHEIRO.cocho);
/** Até o desenho próprio chegar, é o barraco antigo, menor. */
const DO_ALOJAMENTO = 0.7;

/** O paiol troca de tamanho a cada tantas melhorias. */
export const tamanhoDoPaiol = (nivel: number): 1 | 2 | 3 => (nivel < 10 ? 1 : nivel < 30 ? 2 : 3);

const CASAS = ['cenario/barraco', 'cenario/casinha', 'cenario/casaVaranda'] as const satisfies readonly NomeDaFigura[];
/** A chaminé das casas de dois andares é mais alta: quanto a fumaça sobe, em unidades do mundo. */
const FUMACA_A_MAIS = { sobrado: 83, casarao: 97 } as const;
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
  /** Os canteiros e as árvores do quintal já chegaram. */
  readonly jardim?: boolean;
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

export type Construcao = 'casa' | 'galinheiro' | 'paiol' | 'quadro' | 'esterqueira' | `casinha${number}` | `detalhe${number}`;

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

/** A porta do galinheiro, o vão entre o ninho e o cocho, e a parte da chegada em que a galinha ainda está lá dentro. */
const DA_PORTA: Ponto = { x: -0.2, y: 1.3 };
const DO_DESVIO: Ponto = { x: 0, y: 2.6 };
const LA_DENTRO = 0.4;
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
  const [CASA, GALINHEIRO] = [aqui.casa, aqui.galinheiro];
  const [PORTA, DESVIO] = [perto(GALINHEIRO, DA_PORTA), perto(GALINHEIRO, DO_DESVIO)];
  const casa = lugar(CASA);
  const galinheiro = lugar(GALINHEIRO);
  const oNinho = lugar(ninho());
  const oCocho = lugar(comedouro());
  const paiol = lugar(aqui.paiol);
  const quadro = lugar(aqui.quadro);
  const casinhas = aqui.casinhas.map(lugar);
  const esterqueira = lugar(aqui.esterqueira);
  const detalhes = aqui.detalhes.map(lugar);
  const enfeites = aqui.enfeites.map((e) => ({ e, por: lugar(e) }));
  // As luzes ficam na frente do casarão, e não atrás dele.
  detalhes[2]!.corpo.zIndex = CASA.x + CASA.y + 0.02;
  const construcoes = { casa, galinheiro, paiol, quadro, esterqueira };
  const vazio: PecaComSombra = { ...nada, sombra: null, sobre: [] };
  const doJardim = (e: Enfeite | undefined): PecaComSombra => {
    const peca = e && figuras.enfeite(e.figura, { variacao: (e.cor ?? 0) / 3 + 0.01 });
    if (!peca) return vazio;
    const tamanho = e.tamanho ?? 1;
    return { ...peca, escala: peca.escala * tamanho, sombra: peca.sombra && { ...peca.sombra, escala: peca.sombra.escala * tamanho } };
  };
  /** Uma casinha a cada tantas melhorias: o número diz quantas foram. */
  const quantosAlojamentos = new Text({ text: '', style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 30, fontWeight: '700', fill: '#4a342a', stroke: { color: '#fbf5e8', width: 8, join: 'round' } } });
  quantosAlojamentos.anchor.set(0.5, 1);
  quantosAlojamentos.position.copyFrom(paraMundo(aqui.casinhas[0]!));
  quantosAlojamentos.y -= 120;
  por(aqui.casinhas[0]!.x + aqui.casinhas[0]!.y + 3, quantosAlojamentos);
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
  const ovoNoNinho = aviso('ovoPronto', ninho(), 44);

  const galinhas = Array.from({ length: GALINHAS }, (_, i) => {
    const corpo = sprite(nada, { x: 0, y: 0 });
    const sombra: Sprite = sprite(nada, { x: 0, y: 0 });
    por(GALINHEIRO.x + GALINHEIRO.y + 3 + i / 100, corpo);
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
  anelDoPedido.position.copyFrom(paraMundo(aqui.quadro));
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
        const cor = corDoDetalhe(nova.casa, i);
        // Enquanto não chega, uma árvore ou um canteiro guarda o lugar.
        if (cor === null) return detalhe(doJardim(GUARDA_DO_DETALHE[i]));
        const peca = figuras.enfeite(`cenario/detalhe${i + 1}` as NomeDaFigura, { variacao: cor / 3 + 0.01 });
        detalhe(peca ?? vazio);
      });
      for (const { e, por: vestirEnfeite } of enfeites) vestirEnfeite(doJardim(e));
      galinheiro(figuras.peca(nova.arrumado ? 'cenario/galinheiro' : 'cenario/galinheiroVelho'));
      oNinho(figuras.peca(`cenario/ninho${Math.min(3, nova.ovos) as 0 | 1 | 2 | 3}`));
      oCocho(figuras.peca(nova.galinhas.includes('comendo') ? 'cenario/comedouroCheio' : 'cenario/comedouroVazio'));
      const noLugar = (predio: IdPredio) => (nova.fora?.includes(predio) ? null : pecaDoPredio(figuras, nova, predio)) ?? vazio;
      paiol(nova.paiol ? noLugar('paiol') : doJardim(GUARDA_DO_PAIOL));
      quadro(nova.paiol ? figuras.peca('cenario/quadro') : doJardim(GUARDA_DO_QUADRO));
      const prontas = nova.fora?.includes('alojamento') ? 0 : quantasCasinhas(nova.alojamento ?? 0, casinhas.length);
      const umaCasinha = noLugar('alojamento');
      casinhas.forEach((casinha, i) => casinha(i < prontas ? umaCasinha : doJardim(GUARDA_DA_CASINHA[i])));
      esterqueira(noLugar('esterqueira'));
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
    construcao: (qual) => {
      const [, grupo, n] = /^(casinha|detalhe)(\d+)$/.exec(qual) ?? [];
      return grupo ? (grupo === 'casinha' ? casinhas : detalhes)[Number(n)]! : construcoes[qual as keyof typeof construcoes];
    },
    ninho: oNinho.corpo,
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
