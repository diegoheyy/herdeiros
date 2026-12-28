import { LADO_DO_QUARTO, eEstrada, loteDoQuadrado, mesmoLugar, type EnderecoLote, type EnderecoQuadrado } from '../contratos';

/**
 * ONDE TEM CERCA, sem nada de tela.
 *
 * Toda divisa do que é do jogador (a sede, os pedaços e os lotes comprados) é cercada: cerca nova onde um lado é
 * dele e o outro não. Entre lotes que ainda não são dele, a cerca velha marca o que está à venda. A estrada passa.
 * O quintal da casa é cercado também do lado que dá para a terra dele, com passagem onde chega uma rua.
 * Lados de quadrado: X vai de `(x, y)` a `(x + 1, y)`; Y vai de `(x, y)` a `(x, y + 1)`.
 */
export type Cerca = 'velha' | 'nova';
export type Lado = 'X' | 'Y';

export interface Terreno {
  meu(quadrado: EnderecoQuadrado): boolean;
  aVenda(lote: EnderecoLote): boolean;
  /** Se é chão da casa. */
  quintal?(quadrado: EnderecoQuadrado): boolean;
  /** Se por ali se entra no quintal: rua do jogador, ou o ramo que vai até a horta. */
  passagem?(quadrado: EnderecoQuadrado): boolean;
  /** O acostamento, dos dois lados da estrada: trator e carreta passam por ali. */
  saida?(quadrado: EnderecoQuadrado): boolean;
}

export function cercaNaBorda(terreno: Terreno, lado: Lado, x: number, y: number): Cerca | null {
  const a = { x, y };
  const b = lado === 'X' ? { x, y: y - 1 } : { x: x - 1, y };
  // Nenhuma cerca atravessa a estrada, nem a porteira.
  if (lado === 'Y' && (eEstrada(a) || eEstrada(b) || terreno.saida?.(a))) return null;
  const meu = terreno.meu(a);
  if (meu !== terreno.meu(b)) return 'nova';
  if (meu) {
    const beira = terreno.quintal && terreno.quintal(a) !== terreno.quintal(b);
    return beira && !terreno.passagem?.(a) && !terreno.passagem?.(b) ? 'nova' : null;
  }
  const [la, lb] = [loteDoQuadrado(a), loteDoQuadrado(b)];
  return !mesmoLugar(la, lb) && (terreno.aVenda(la) || terreno.aVenda(lb)) ? 'velha' : null;
}

/**
 * Cada tramo traz o mourão do começo. Onde uma fileira acaba sem outro tramo começando, falta o do fim: este diz
 * de que cerca e de que lado ele é; `null` quando não falta nada.
 */
export function mouraoQueFalta(terreno: Terreno, x: number, y: number): { cerca: Cerca; lado: Lado } | null {
  if (cercaNaBorda(terreno, 'X', x, y) || cercaNaBorda(terreno, 'Y', x, y)) return null;
  // Cerca só corre pela divisa dos quartos: ao longo da estrada não há nenhuma, e o mourão ficaria sozinho.
  const deX = y % LADO_DO_QUARTO === 0 ? cercaNaBorda(terreno, 'X', x - 1, y) : null;
  if (deX) return { cerca: deX, lado: 'X' };
  const deY = x % LADO_DO_QUARTO === 0 ? cercaNaBorda(terreno, 'Y', x, y - 1) : null;
  return deY && { cerca: deY, lado: 'Y' };
}
