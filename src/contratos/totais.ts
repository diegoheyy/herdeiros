import type { Produtos } from './planta';
import type { HoraDoAparelho } from './tempo';

/**
 * TOTAIS: o que a fazenda já produziu e vendeu, desde que a conta começou. Só cresce, e não muda nada no jogo.
 *
 * Produzido é o que entrou no cesto ou no paiol: colhido, recolhido dos bichos ou saído de uma fábrica. O que depois
 * virou ração ou ingrediente continua contado. Vendido só conta quando a caminhonete volta com as moedas.
 */
export interface Totais {
  /** Quando a fazenda nasceu, ou, na que já existia, quando ela abriu nesta versão: o que veio antes não se recupera. */
  readonly desde: HoraDoAparelho;
  readonly produzido: Produtos;
  readonly vendido: Produtos;
  /** Moedas trazidas pela caminhonete e pela carreta, pedidos incluídos. */
  readonly recebido: number;
}
