import { Sprite, type Container, type Texture } from 'pixi.js';
import type { Ponto } from '../contratos';
import type { Efeitos } from './efeitos';
import type { Peca } from './figuras';
import { vestir } from './lote-no-mapa';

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

export const FUMACA_MS = 3000;
/** Quando, dentro da obra, a velha vira a nova, já toda coberta. */
const TROCA = 0.55;

/**
 * Conserto de casa e galinheiro: a fumaça cobre tudo, ouvem-se serra e martelo, e ela baixa com a nova pronta.
 * `largo` é a largura da construção, em unidades do mundo.
 */
export function fumacar(efeitos: Efeitos, novo: Sprite, sombra: Sprite, velha: { textura: Texture; ax: number; ay: number; escala: number }, em: Ponto, nuvem: Peca, largo: number): void {
  const foto = new Sprite(velha.textura);
  foto.anchor.set(velha.ax, velha.ay);
  foto.scale.set(velha.escala);
  foto.position.set(em.x, em.y);
  efeitos.camada.addChild(foto);
  const flocos = Array.from({ length: 22 }, (_, i) => {
    const s = new Sprite();
    vestir(s, nuvem);
    efeitos.camada.addChild(s);
    // Espalhados em fileiras sobre a construção, sempre do mesmo jeito.
    const [coluna, fileira] = [i % 5, Math.floor(i / 5)];
    return { s, x: (coluna / 4 - 0.5) * largo + (((i * 37) % 30) - 15), y: 16 - fileira * largo * 0.21 - ((i * 23) % 26), tamanho: (largo / 190) * (1 + ((i * 7) % 5) / 9), fase: i * 1.7 };
  });
  efeitos.obra(
    FUMACA_MS,
    (k) => {
      if (novo.destroyed || foto.destroyed) return;
      foto.visible = k < TROCA;
      novo.visible = sombra.visible = k >= TROCA;
      const sobe = limitar(k / 0.18);
      const baixa = limitar((k - 0.68) / 0.32);
      for (const f of flocos) {
        const gira = Math.sin(k * 18 + f.fase);
        f.s.position.set(em.x + f.x * (1 + 0.5 * baixa) + 7 * gira, em.y + f.y * (1 - 0.85 * baixa) + 6 * Math.cos(k * 15 + f.fase));
        f.s.scale.set(nuvem.escala * f.tamanho * (0.3 + 0.7 * balanco(sobe)) * (1 + 0.08 * gira) * (1 - 0.35 * baixa));
        f.s.alpha = k < 1 ? 1 - baixa * baixa : 0;
      }
    },
    () => {
      foto.destroy();
      for (const f of flocos) f.s.destroy();
    },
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
