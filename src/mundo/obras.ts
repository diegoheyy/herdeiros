import { Sprite, type Container, type Texture } from 'pixi.js';
import type { Ponto } from '../contratos';
import type { Efeitos } from './efeitos';

/**
 * AS OBRAS
 *
 * Nada que se compra aparece do nada: a casa encolhe e a nova sobe, a placa cai, a cerca velha some e a nova se
 * levanta em sequência. A fazenda já mudou quando a obra começa; isto é só o desenho chegando lá.
 */
const CASA_MS = 1600;
const CERCA_MS = 1500;
/** Parte da obra em que a velha encolhe; no resto, a nova sobe. */
const DERRUBA = 0.45;
const POEIRAS = 12;

const limitar = (k: number): number => Math.min(1, Math.max(0, k));
/** Sobe, passa um pouco do tamanho e assenta. */
const balanco = (u: number): number => 1 - (1 - u) ** 2 * Math.cos(u * 9);

/** A construção no lugar `novo` troca de figura. `velha` é a foto do que havia ali. */
export function reformar(efeitos: Efeitos, novo: Sprite, sombra: Sprite, velha: { textura: Texture; ax: number; ay: number; escala: number }, em: Ponto): void {
  const foto = new Sprite(velha.textura);
  foto.anchor.set(velha.ax, velha.ay);
  foto.position.set(em.x, em.y);
  efeitos.camada.addChild(foto);
  const [sx, sy] = [novo.scale.x, novo.scale.y];
  let poeiras = 0;
  efeitos.obra(
    CASA_MS,
    (k) => {
      if (novo.destroyed || foto.destroyed) return;
      const u = limitar(k / DERRUBA);
      const v = limitar((k - DERRUBA) / (1 - DERRUBA));
      const caiu = k >= DERRUBA;
      foto.visible = !caiu;
      foto.scale.set(velha.escala * (1 + 0.1 * u), velha.escala * (1 - 0.8 * u * u));
      foto.rotation = 0.035 * Math.sin(u * 32) * (1 - u);
      novo.visible = sombra.visible = caiu;
      novo.scale.set(sx, k < 1 ? sy * (0.2 + 0.8 * balanco(v)) : sy);
      if (k < 1 && k * POEIRAS * 1.25 > poeiras) {
        poeiras++;
        efeitos.poeira({ x: em.x + ((poeiras * 47) % 160) - 80, y: em.y - ((poeiras * 29) % 50) });
      }
    },
    () => foto.destroy(),
  );
}

/** Construção que não existia: sobe do chão, com poeira. */
export function erguer(efeitos: Efeitos, novo: Sprite, sombra: Sprite, em: Ponto): void {
  const sy = novo.scale.y;
  let poeiras = 0;
  efeitos.obra(CASA_MS, (k) => {
    if (novo.destroyed) return;
    sombra.visible = k > 0.3;
    novo.scale.y = k < 1 ? sy * Math.max(0.05, balanco(k)) : sy;
    if (k < 0.6 && k * POEIRAS > poeiras) {
      poeiras++;
      efeitos.poeira({ x: em.x + ((poeiras * 47) % 130) - 65, y: em.y - ((poeiras * 29) % 40) });
    }
  });
}

/** Placa ou tramo de cerca, onde está no mapa. */
export interface Marco {
  readonly coisa: Container;
  readonly placa: boolean;
}

/**
 * `saem` são os que a compra tirou (já soltos do lote, com o lugar no mapa); `entram`, os novos. A placa cai, a
 * cerca velha baixa e a nova se levanta, um tramo depois do outro.
 */
export function cercar(efeitos: Efeitos, saem: readonly Marco[], entram: readonly Marco[]): void {
  for (const { coisa } of saem) efeitos.camada.addChild(coisa);
  const alturas = entram.map(({ coisa }) => coisa.scale.y);
  const tamanhos = saem.map(({ coisa }) => coisa.scale.y);
  efeitos.obra(
    CERCA_MS,
    (k) => {
      saem.forEach(({ coisa, placa }, i) => {
        if (coisa.destroyed) return;
        const u = limitar(k / (placa ? 0.55 : 0.35));
        if (placa) coisa.rotation = 1.45 * u * u;
        else coisa.scale.y = tamanhos[i]! * (1 - 0.9 * u);
        coisa.alpha = placa ? limitar((0.75 - k) / 0.2) : 1 - u;
      });
      entram.forEach(({ coisa }, i) => {
        if (coisa.destroyed) return;
        const comeca = 0.3 + (0.45 * i) / Math.max(1, entram.length);
        const u = limitar((k - comeca) / 0.25);
        coisa.visible = k >= comeca;
        coisa.scale.y = k < 1 ? alturas[i]! * balanco(u) : alturas[i]!;
      });
    },
    () => {
      for (const { coisa } of saem) if (!coisa.destroyed) coisa.destroy({ children: true });
    },
  );
}
