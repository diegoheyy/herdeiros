import { Container, type Sprite } from 'pixi.js';
import { direcaoDoPasso, paraMundo, type Ponto } from '../contratos';
import type { Figuras } from './figuras';
import { sprite, vestir } from './lote-no-mapa';
import { PORTEIRA } from './sede';
import { NA_VAGA, type OndeVai } from './viagem';

/**
 * A caminhonete, numa camada só dela e fora de qualquer lote: ela anda pela estrada muito além da sede, e continua
 * andando com a casa fora da tela. Lugares em quadrados da sede.
 */
export interface CaminhoneteNoMapa {
  readonly rua: Container;
  /** Põe a caminhonete onde `ondeVai` disser. Devolve se mudou alguma coisa. */
  dirigir(onde: OndeVai, ms: number): boolean;
}

export function montarCaminhonete(figuras: Figuras): CaminhoneteNoMapa {
  const rua = new Container();
  const nada = figuras.miudeza('vazio');
  const sombra = sprite(nada, { x: 0, y: 0 });
  const carro = new Container();
  const corpo = sprite(nada, { x: 0, y: 0 });
  carro.addChild(corpo);
  rua.addChild(sombra, carro);
  // Ela passa no meio da porteira: a porteira inteira por baixo (na sede), e só o mourão da frente por cima.
  const mourao = figuras.enfeite('cenario/porteiraFrente');
  if (mourao) rua.addChild(sprite(mourao, paraMundo(PORTEIRA)));
  let desenhada = '';
  const dirigir = ({ lugar, virada, sequencia, cheia }: OndeVai, ms: number): boolean => {
    const peca = figuras.caminhonete(cheia, { ms, sequencia, direcao: direcaoDoPasso(virada.x, virada.y) });
    const p: Ponto = paraMundo(lugar);
    const agora = [p.x, p.y, peca.textura.uid, ...peca.sobre.map((r) => r.textura.uid)].join();
    if (agora === desenhada) return false;
    desenhada = agora;
    vestir(corpo, peca);
    // As rodas, por cima. São sempre as mesmas duas ou três peças, que trocam de quadro.
    while (carro.children.length < 1 + peca.sobre.length) carro.addChild(sprite(nada, { x: 0, y: 0 }));
    carro.children.slice(1).forEach((roda, i) => vestir(roda as Sprite, peca.sobre[i] ?? nada));
    carro.position.set(p.x, p.y);
    vestir(sombra, peca.sombra ?? nada);
    sombra.alpha = 0.27;
    sombra.position.set(p.x, p.y);
    return true;
  };
  dirigir(NA_VAGA, 0);
  return { rua, dirigir };
}
