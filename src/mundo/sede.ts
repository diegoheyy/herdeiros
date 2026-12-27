import { Container, type Sprite } from 'pixi.js';
import { direcaoDoPasso, paraMundo, type NivelDaCasa, type NomeDaFigura, type Ponto, type SituacaoDaGalinha } from '../contratos';
import type { Figuras, PecaComSombra } from './figuras';
import { GALINHAS, ondeAnda } from './galinhas';
import { sprite, vestir } from './lote-no-mapa';

/**
 * A SEDE: casa virada para a horta, galinheiro, ninho, comedouro, galinhas e porteira na divisa. Os lugares são
 * em quadrados, contados do canto do lote da sede. A caminhonete é de `caminhonete.ts`.
 */
export const CASA: Ponto = { x: 2.2, y: 8 };
export const GALINHEIRO: Ponto = { x: 8.5, y: 3 };
export const NINHO: Ponto = { x: 7, y: 5 };
export const COMEDOURO: Ponto = { x: 9.5, y: 5.6 };
export const PORTEIRA: Ponto = { x: 12, y: 10 };

const CASAS: Readonly<Record<NivelDaCasa, NomeDaFigura>> = { 1: 'cenario/barraco', 2: 'cenario/casinha', 3: 'cenario/casaVaranda' };

/** O que a fazenda diz sobre a sede agora. */
export interface VidaNaSede {
  readonly casa: NivelDaCasa;
  readonly arrumado: boolean;
  /** Uma por galinha, na ordem do estado. */
  readonly galinhas: readonly (SituacaoDaGalinha | 'comendo')[];
  readonly ovos: number;
}

export interface SedeNoMapa {
  /** Troca casa, galinheiro, ninho e comedouro pelo que a fazenda diz. Devolve se mudou alguma coisa. */
  mostrar(vida: VidaNaSede): boolean;
  /** Fumaça e galinhas no instante `ms`. Conta pura: não depende de quando foi chamado antes. */
  mexer(ms: number): void;
}

export function montarSede(
  figuras: Figuras,
  sombras: Container,
  por: (fundo: number, coisa: Container) => void,
): SedeNoMapa {
  const nada = figuras.miudeza('vazio');
  /** Um lugar fixo cuja figura troca. */
  const lugar = (em: Ponto) => {
    const p = paraMundo(em);
    const corpo = sprite(nada, p);
    const sombra = sprite(nada, p);
    por(em.x + em.y, corpo);
    sombras.addChild(sombra);
    return (peca: PecaComSombra) => {
      vestir(corpo, peca);
      vestir(sombra, peca.sombra ?? nada);
    };
  };
  const casa = lugar(CASA);
  const galinheiro = lugar(GALINHEIRO);
  const ninho = lugar(NINHO);
  const comedouro = lugar(COMEDOURO);
  const fumaca = sprite(figuras.peca('cenario/fumaca'), paraMundo(CASA));
  por(CASA.x + CASA.y + 0.01, fumaca);

  const porteira = figuras.peca('cenario/porteira');
  por(PORTEIRA.x + PORTEIRA.y, sprite(porteira, paraMundo(PORTEIRA)));
  if (porteira.sombra) sombras.addChild(sprite(porteira.sombra, paraMundo(PORTEIRA)));

  const galinhas = Array.from({ length: GALINHAS }, (_, i) => {
    const corpo = sprite(nada, { x: 0, y: 0 });
    const sombra: Sprite = sprite(nada, { x: 0, y: 0 });
    por(CASA.x + CASA.y + 1 + i / 100, corpo);
    sombras.addChild(sombra);
    return { corpo, sombra };
  });

  let vida: VidaNaSede | null = null;
  let quando = 0;
  const mexer = (ms: number): void => {
    quando = ms;
    vestir(fumaca, figuras.peca('cenario/fumaca', { ms }));
    galinhas.forEach(({ corpo, sombra }, i) => {
      const situacao = vida?.galinhas[i];
      corpo.visible = sombra.visible = situacao !== undefined;
      if (!situacao) return;
      const { lugar: onde, sequencia, anda } = ondeAnda(i, ms, situacao);
      const peca = figuras.peca('movel/galinha', { ms, sequencia, direcao: direcaoDoPasso(anda.x, anda.y) });
      const p = paraMundo(onde);
      vestir(corpo, peca);
      corpo.position.set(p.x, p.y);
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
      casa(figuras.peca(CASAS[nova.casa]));
      galinheiro(figuras.peca(nova.arrumado ? 'cenario/galinheiro' : 'cenario/galinheiroVelho'));
      ninho(figuras.peca(`cenario/ninho${Math.min(3, nova.ovos) as 0 | 1 | 2 | 3}`));
      comedouro(figuras.peca(nova.galinhas.includes('comendo') ? 'cenario/comedouroCheio' : 'cenario/comedouroVazio'));
      mexer(quando);
      return true;
    },
    mexer,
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
