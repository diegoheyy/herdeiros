import type { Produtos } from './planta';
import type { TempoDeJogo } from './tempo';

/**
 * VIAGEM DA CAMINHONETE
 *
 * Vender põe o cesto na caminhonete e ela sai. A moeda entra quando ela volta: na primeira ação
 * (ou `passarTempo`) depois da hora, também com o jogo fechado. Guarda QUANDO saiu, nunca "quanto
 * falta". Uma viagem por vez.
 *
 * Exemplo:
 * ```ts
 * const volta = regras.viagemVoltaEm(estado); // null: está na porteira
 * if (volta !== null) mostrarNaEstrada((agora - estado.viagem!.saiuEm) / (volta - estado.viagem!.saiuEm));
 * ```
 */
export interface Viagem {
  readonly saiuEm: TempoDeJogo;
  readonly itens: Produtos;
  /** Quanto entra na volta. Fechado na saída: preço que mudar no meio do caminho não conta. */
  readonly moedas: number;
  /** Experiência que chega junto, na volta. Só com os pedidos abertos. */
  readonly experiencia?: number;
  /** É a entrega de um pedido, e não uma venda. */
  readonly pedido?: boolean;
}
