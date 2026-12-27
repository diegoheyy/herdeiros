import type { Container, Sprite } from 'pixi.js';
import { direcaoDoPasso, paraMundo, type Ponto } from '../contratos';
import type { Figuras } from './figuras';
import { GALINHAS, ondeAnda } from './galinhas';
import { sprite, vestir } from './lote-no-mapa';

/**
 * A SEDE: casinha virada para a horta, caminhonete na estrada, porteira na divisa. Os lugares são em
 * quadrados, contados do canto do lote da sede.
 */
const CASA: Ponto = { x: 2.2, y: 8 };
const CAMINHONETE: Ponto = { x: 7.6, y: 10 };
const PORTEIRA: Ponto = { x: 12, y: 10 };

export interface SedeNoMapa {
  /** Fumaça e galinhas no instante `ms`. Conta pura: não depende de quando foi chamado antes. */
  mexer(ms: number): void;
}

export function montarSede(
  figuras: Figuras,
  sombras: Container,
  por: (fundo: number, coisa: Container) => void,
): SedeNoMapa {
  const casa = paraMundo(CASA);
  const pecaDaCasa = figuras.peca('cenario/casinha');
  por(CASA.x + CASA.y, sprite(pecaDaCasa, casa));
  if (pecaDaCasa.sombra) sombras.addChild(sprite(pecaDaCasa.sombra, casa));
  const fumaca = sprite(figuras.peca('cenario/fumaca'), casa);
  por(CASA.x + CASA.y + 0.01, fumaca);

  const caminhonete = figuras.peca('movel/caminhonete', { direcao: 'SE' });
  por(CAMINHONETE.x + CAMINHONETE.y, sprite(caminhonete, paraMundo(CAMINHONETE)));
  if (caminhonete.sombra) sombras.addChild(sprite(caminhonete.sombra, paraMundo(CAMINHONETE)));

  const porteira = figuras.peca('cenario/porteira');
  por(PORTEIRA.x + PORTEIRA.y, sprite(porteira, paraMundo(PORTEIRA)));
  if (porteira.sombra) sombras.addChild(sprite(porteira.sombra, paraMundo(PORTEIRA)));

  const galinhas = Array.from({ length: GALINHAS }, (_, i) => {
    const peca = figuras.peca('movel/galinha');
    const corpo = sprite(peca, { x: 0, y: 0 });
    const sombra: Sprite | null = peca.sombra ? sprite(peca.sombra, { x: 0, y: 0 }) : null;
    por(CASA.x + CASA.y + 1 + i / 100, corpo);
    if (sombra) sombras.addChild(sombra);
    return { corpo, sombra };
  });

  const mexer = (ms: number): void => {
    vestir(fumaca, figuras.peca('cenario/fumaca', { ms }));
    galinhas.forEach(({ corpo, sombra }, i) => {
      const { lugar, sequencia, anda } = ondeAnda(i, ms);
      const peca = figuras.peca('movel/galinha', { ms, sequencia, direcao: direcaoDoPasso(anda.x, anda.y) });
      const p = paraMundo(lugar);
      vestir(corpo, peca);
      corpo.position.set(p.x, p.y);
      if (sombra && peca.sombra) {
        vestir(sombra, peca.sombra);
        sombra.position.set(p.x, p.y);
      }
    });
  };
  mexer(0);
  return { mexer };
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
