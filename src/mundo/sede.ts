import { Container, type Sprite } from 'pixi.js';
import { direcaoDoPasso, paraMundo, type Ponto } from '../contratos';
import type { Figuras } from './figuras';
import { GALINHAS, ondeAnda } from './galinhas';
import { sprite, vestir } from './lote-no-mapa';
import { NA_VAGA, type OndeVai } from './viagem';

/**
 * A SEDE: casinha virada para a horta, caminhonete na estrada, porteira na divisa. Os lugares são em
 * quadrados, contados do canto do lote da sede.
 */
const CASA: Ponto = { x: 2.2, y: 8 };
const PORTEIRA: Ponto = { x: 12, y: 10 };

export interface SedeNoMapa {
  /** Fumaça e galinhas no instante `ms`. Conta pura: não depende de quando foi chamado antes. */
  mexer(ms: number): void;
  /**
   * A caminhonete, numa camada só dela: ao passar pela porteira ela entra por cima do lote vizinho, e não pode ser
   * coberta pelo mato que está atrás dela.
   */
  readonly rua: Container;
  /** Põe a caminhonete onde `ondeVai` disser. Devolve se mudou alguma coisa. */
  dirigir(onde: OndeVai, ms: number): boolean;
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

  const rua = new Container();
  const nada = figuras.miudeza('vazio');
  const carro = new Container();
  const caminhonete = sprite(nada, { x: 0, y: 0 });
  carro.addChild(caminhonete);
  const sombraDela = sprite(nada, { x: 0, y: 0 });
  rua.addChild(carro);
  // Ela passa no meio da porteira: a porteira inteira por baixo, e só o mourão da frente por cima.
  const mourao = figuras.enfeite('cenario/porteiraFrente');
  if (mourao) rua.addChild(sprite(mourao, paraMundo(PORTEIRA)));
  sombras.addChild(sombraDela);
  let desenhada = '';
  const dirigir = (onde: OndeVai, ms: number): boolean => {
    const { lugar, virada, sequencia, cheia, aparece } = onde;
    const peca = figuras.caminhonete(cheia, { ms, sequencia, direcao: direcaoDoPasso(virada.x, virada.y) });
    const p = paraMundo(lugar);
    const agora = [p.x, p.y, aparece, peca.textura.uid, ...peca.sobre.map((r) => r.textura.uid)].join();
    if (agora === desenhada) return false;
    desenhada = agora;
    vestir(caminhonete, peca);
    // As rodas, por cima. São sempre as mesmas duas ou três peças, que trocam de quadro.
    while (carro.children.length < 1 + peca.sobre.length) carro.addChild(sprite(nada, { x: 0, y: 0 }));
    carro.children.slice(1).forEach((roda, i) => vestir(roda as Sprite, peca.sobre[i] ?? nada));
    carro.position.set(p.x, p.y);
    carro.alpha = aparece;
    vestir(sombraDela, peca.sombra ?? nada);
    sombraDela.position.set(p.x, p.y);
    sombraDela.alpha = aparece;
    return true;
  };
  dirigir(NA_VAGA, 0);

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
  return { mexer, rua, dirigir };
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
