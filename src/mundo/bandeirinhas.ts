import { Container, Graphics, Text } from 'pixi.js';
import { paraMundo, type Ponto } from '../contratos';
import { aqui } from './arrumacao';
import type { Efeitos } from './efeitos';
import type { LoteNoMapa } from './lote-no-mapa';

/**
 * AS BANDEIRINHAS DAS METAS (Etapa 7): um varal de festa junina no quintal, com uma bandeirinha por meta recebida.
 * Cabem doze; da 13ª em diante o varal recomeça trocando a cor das primeiras, e uma plaquinha mostra o total.
 *
 * Desenhado uma vez: só é refeito quando o total muda ou o lote da casa é refeito.
 */
export const NO_VARAL = 12;
const CORES = [0xcf6f5c, 0xefc65f, 0x9bb9c2, 0x92a968, 0xe38d4f, 0xf4e8d2] as const;
const TRACO = 0x4a342a;
const ALTURA = 150;
/** Meio comprimento, em quadrados, ao longo de x. */
const MEIO = 1.35;
const BARRIGA = 26;
const CHEGA_MS = 800;

/** A cor de cada lugar do varal: a cada volta, a próxima da lista. */
export function coresDoVaral(feitas: number): number[] {
  return Array.from({ length: Math.min(NO_VARAL, feitas) }, (_, i) => CORES[(i + Math.floor((feitas - 1 - i) / NO_VARAL)) % CORES.length]!);
}
/** O lugar onde caiu a última. */
export const lugarDaUltima = (feitas: number): number => (feitas - 1) % NO_VARAL;

interface Desenho {
  readonly dono: LoteNoMapa;
  readonly feitas: number;
  readonly em: Ponto;
  readonly casa: Container;
  readonly sombra: Graphics;
}

export function montarBandeirinhas(efeitos: Efeitos, calmo: () => boolean) {
  let d: Desenho | null = null;
  /** Acabou de receber: a bandeirinha nova chega à vista. */
  let chegando = false;

  function tirar(): boolean {
    if (!d) return false;
    if (!d.casa.destroyed) d.casa.destroy({ children: true });
    if (!d.sombra.destroyed) d.sombra.destroy();
    d = null;
    return true;
  }

  /** As pontas do varal em relação ao meio dele. */
  const ponta = (lado: -1 | 1): Ponto => paraMundo({ x: lado * MEIO, y: 0 });
  const naCorda = (u: number): Ponto => {
    const [a, b] = [ponta(-1), ponta(1)];
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u - ALTURA + BARRIGA * 4 * u * (1 - u) };
  };

  function desenhar(item: LoteNoMapa, feitas: number): Desenho {
    const local = { ...aqui.varal };
    const em = paraMundo(local);
    const casa = new Container();
    casa.position.copyFrom(em);
    const sombra = item.sombras.addChild(new Graphics());
    const postes = casa.addChild(new Graphics());
    for (const lado of [-1, 1] as const) {
      const pe = ponta(lado);
      postes.rect(pe.x - 4, pe.y - ALTURA - 10, 8, ALTURA + 10).fill({ color: 0xc8a076 }).stroke({ color: TRACO, width: 2.4 });
      postes.circle(pe.x, pe.y - ALTURA - 12, 7).fill({ color: 0xcf6f5c }).stroke({ color: TRACO, width: 2.4 });
      sombra.ellipse(em.x + pe.x + 14, em.y + pe.y - 3, 22, 7).fill({ color: 0x6d5a78 });
    }
    const corda = Array.from({ length: 17 }, (_, i) => naCorda(i / 16));
    postes.moveTo(corda[0]!.x, corda[0]!.y);
    for (const p of corda.slice(1)) postes.lineTo(p.x, p.y);
    postes.stroke({ color: TRACO, width: 2.4 });
    coresDoVaral(feitas).forEach((cor, i) => {
      const u = (i + 0.5) / NO_VARAL;
      const meia = 0.4 / NO_VARAL;
      const [a, b] = [naCorda(u - meia), naCorda(u + meia)];
      const [mx, my] = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      // Rabo de andorinha, como as de festa junina.
      const bandeira = new Graphics()
        .poly([a.x - mx, a.y - my, b.x - mx, b.y - my, b.x - mx, b.y - my + 30, 0, 21, a.x - mx, a.y - my + 30])
        .fill({ color: cor })
        .stroke({ color: TRACO, width: 2, join: 'round' });
      bandeira.position.set(mx, my);
      casa.addChild(bandeira);
    });
    if (feitas > NO_VARAL) {
      const pe = ponta(1);
      const placa = casa.addChild(new Graphics());
      placa.roundRect(pe.x - 25, pe.y - 78, 50, 34, 7).fill({ color: 0xf4e3c1 }).stroke({ color: TRACO, width: 3 });
      const letras = casa.addChild(new Text({ text: `${feitas}`, style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 24, fontWeight: '700', fill: '#4a342a' } }));
      letras.anchor.set(0.5);
      letras.position.set(pe.x, pe.y - 61);
    }
    item.encaixar(casa, local.x + local.y);
    return { dono: item, feitas, em, casa, sombra };
  }

  /** A nova cai no lugar dela; o primeiro varal sobe do chão junto. */
  function chegar(desenho: Desenho, primeiro: boolean): void {
    const bandeira = desenho.casa.children[1 + lugarDaUltima(desenho.feitas)]!;
    const y = bandeira.y;
    efeitos.obra(CHEGA_MS, (k) => {
      if (desenho.casa.destroyed) return;
      const sobra = (1 - Math.min(1, k)) ** 2;
      bandeira.y = y - 90 * sobra;
      bandeira.alpha = Math.min(1, k * 4);
      if (primeiro) desenho.casa.scale.y = k < 1 ? Math.max(0.05, 1 - sobra) : 1;
    });
  }

  return {
    /** `item`: o lote da casa, se estiver montado. Devolve se o desenho mudou. */
    mostrar(feitas: number, item: LoteNoMapa | null): boolean {
      if (!item) return false;
      if (d && d.dono === item && d.feitas === feitas && !d.casa.destroyed) return false;
      const antes = d?.feitas ?? 0;
      const saiu = tirar();
      if (feitas <= 0) return saiu;
      d = desenhar(item, feitas);
      if (chegando && !calmo()) chegar(d, antes === 0 && feitas === 1);
      chegando = false;
      return true;
    },
    recebeu(): void {
      chegando = true;
    },
  };
}
