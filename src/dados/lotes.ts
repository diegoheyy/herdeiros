/**
 * LOTES
 *
 * Preço do próximo lote = PRECO_BASE x (quantos lotes você já tem) elevado a SUBIDA.
 *
 * É potência de propósito, e não "tantos por cento a mais": assim o preço sobe sempre, mas cada
 * vez mais devagar em proporção, e a fazenda não trava. Subir a SUBIDA pesa nos lotes de longe;
 * subir o PRECO_BASE pesa em todos por igual.
 */
export const PRECO_BASE_DO_LOTE = 100;
export const SUBIDA_DO_LOTE = 1.8;
