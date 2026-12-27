/**
 * MANCHAS: onde vai o aviso de colher (e o anel de quanto falta).
 *
 * Quadrados que se encostam, mesmo pela ponta, dividem um aviso só, no meio deles. Mancha maior que um quarto
 * ganha um por quarto. O aviso não cobre placa nem construção, e não muda de lugar enquanto o dele continuar valendo.
 * Tudo dentro de um lote; os quadrados são os índices dele.
 */
import { LADO_DO_LOTE, LADO_DO_QUARTO } from '../contratos';

/** Abaixo deste zoom é "de longe": um aviso por lote. */
export const ZOOM_DE_LONGE = 0.3;

const coluna = (i: number) => i % LADO_DO_LOTE;
const linha = (i: number) => Math.floor(i / LADO_DO_LOTE);

export function manchas(indices: readonly number[], mesma: (primeiro: number, outro: number) => boolean = () => true): number[][] {
  const soltos = new Set(indices);
  const todas: number[][] = [];
  for (const primeiro of indices) {
    if (!soltos.delete(primeiro)) continue;
    const juntos = [primeiro];
    for (const i of juntos) {
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          const [x, y] = [coluna(i) + dx, linha(i) + dy];
          const v = y * LADO_DO_LOTE + x;
          if (x < 0 || x >= LADO_DO_LOTE || !soltos.has(v) || !mesma(primeiro, v)) continue;
          soltos.delete(v);
          juntos.push(v);
        }
      }
    }
    todas.push(juntos);
  }
  return todas;
}

/** A que não cabe num quarto se divide pelos quartos que ocupa. */
export function repartir(mancha: readonly number[]): number[][] {
  const lado = (f: (i: number) => number) => Math.max(...mancha.map(f)) - Math.min(...mancha.map(f)) + 1;
  if (lado(coluna) <= LADO_DO_QUARTO && lado(linha) <= LADO_DO_QUARTO) return [[...mancha]];
  const quartos = new Map<string, number[]>();
  for (const i of mancha) {
    const chave = `${Math.floor(coluna(i) / LADO_DO_QUARTO)},${Math.floor(linha(i) / LADO_DO_QUARTO)}`;
    quartos.set(chave, [...(quartos.get(chave) ?? []), i]);
  }
  return [...quartos.values()];
}

/**
 * O quadrado do aviso: o de antes, se ainda é da mancha e está livre; senão o livre mais perto do meio dela.
 * Com a mancha toda coberta, vai para o pronto livre mais perto (`todos`); sem nenhum, fica sem aviso.
 */
export function lugarDoAviso(
  mancha: readonly number[],
  antes: Iterable<number>,
  livre: (i: number) => boolean = () => true,
  todos: readonly number[] = mancha,
): number | null {
  for (const i of antes) if (mancha.includes(i) && livre(i)) return i;
  const media = (f: (i: number) => number) => mancha.reduce((s, i) => s + f(i), 0) / mancha.length;
  const [mx, my] = [media(coluna), media(linha)];
  const longe = (i: number) => Math.hypot(coluna(i) - mx, linha(i) - my);
  const maisPerto = (de: readonly number[]) => de.filter(livre).sort((a, b) => longe(a) - longe(b))[0];
  return maisPerto(mancha) ?? maisPerto(todos) ?? null;
}
