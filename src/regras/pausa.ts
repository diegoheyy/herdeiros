import type { TipoDeAcao } from '../contratos';

/**
 * EM PAUSA o relógio não anda, e o jogador organiza: áreas, estradas, ajudantes, prédios e compras.
 * Só não dá o que é trabalho da fazenda andando: mexer na horta, recolher, vender e entregar.
 */
const SO_COM_O_TEMPO_ANDANDO: ReadonlySet<TipoDeAcao> = new Set<TipoDeAcao>([
  'limpar', 'preparar', 'plantar', 'regar', 'adubar', 'colher',
  'recolherOvos', 'recolherDosBichos', 'alimentar',
  'vender', 'guardar', 'pegar', 'entregarPedido', 'trocarPedido',
]);

export const podeEmPausa = (tipo: TipoDeAcao): boolean => !SO_COM_O_TEMPO_ANDANDO.has(tipo);
