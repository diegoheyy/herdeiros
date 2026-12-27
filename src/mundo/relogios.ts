import type { Sprite } from 'pixi.js';
import type { Figuras } from './figuras';
import { vestir } from './lote-no-mapa';
import type { NomeDaMiudeza } from './miudezas';

/** O anel de "quanto falta". Só troca a textura quando muda o passo; devolve se mudou o desenho. */
export function encher(figuras: Figuras, anel: Sprite, fracao: number | null): boolean {
  const ve = fracao !== null;
  let mudou = anel.visible !== ve;
  anel.visible = ve;
  if (fracao === null) return mudou;
  const peca = figuras.miudeza(`anel${Math.min(11, Math.max(0, Math.floor(fracao * 12)))}` as NomeDaMiudeza);
  if (anel.texture !== peca.textura) {
    vestir(anel, peca);
    mudou = true;
  }
  return mudou;
}

/**
 * Para o que o estado só diz quando acaba (o pedido novo): o anel conta a partir da primeira vez que se vê.
 */
export function desdeQueVi() {
  const primeiro = new Map<number, number>();
  return (termina: number, agora: number): number => {
    const falta = termina - agora;
    const total = primeiro.get(termina) ?? falta;
    primeiro.set(termina, total);
    return total > 0 ? 1 - falta / total : 1;
  };
}
