import type { EnderecoLote, EnderecoQuadrado } from './medidas';
import type { IdMelhoria } from './melhorias';
import type { IdCultura } from './planta';
import type { HoraDoAparelho } from './tempo';

/**
 * AÇÕES
 *
 * O único jeito de mudar o estado. São dados simples, que podem ser guardados e repetidos: a mesma
 * sequência de ações, a partir do mesmo estado, dá sempre o mesmo resultado.
 *
 * - `em` é a hora do aparelho, posta por quem manda (`Date.now()` na tela, hora inventada no robô).
 * - `alvos` são os quadrados tocados NAQUELE instante do gesto. Num arrasto, a mão manda uma ação
 *   a cada quadrado novo por onde passa, e não uma só no fim.
 * - Alvo que não serve (colher onde não há nada) é pulado em silêncio, para o arrasto não reclamar.
 *
 * Exemplo:
 * ```ts
 * jogo.executar({ tipo: 'plantar', em: Date.now(), cultura: 'alface', alvos: [{ x: 3, y: 4 }] });
 * ```
 */
export type Acao =
  | AcaoNosQuadrados<'limpar'>
  | AcaoNosQuadrados<'preparar'>
  | (AcaoNosQuadrados<'plantar'> & { readonly cultura: IdCultura })
  | AcaoNosQuadrados<'regar'>
  | AcaoNosQuadrados<'colher'>
  /** Põe o cesto inteiro na caminhonete e recebe. */
  | AcaoSimples<'vender'>
  | (AcaoSimples<'comprarLote'> & { readonly lote: EnderecoLote })
  | (AcaoSimples<'comprarMelhoria'> & { readonly melhoria: IdMelhoria })
  /** Só acerta o relógio. Mandada ao abrir o jogo e ao voltar para ele. */
  | AcaoSimples<'passarTempo'>;

export type TipoDeAcao = Acao['tipo'];

interface AcaoSimples<T extends string> {
  readonly tipo: T;
  readonly em: HoraDoAparelho;
}

interface AcaoNosQuadrados<T extends string> extends AcaoSimples<T> {
  readonly alvos: readonly EnderecoQuadrado[];
}
