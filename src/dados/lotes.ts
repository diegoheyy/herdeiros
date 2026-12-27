/**
 * LOTES
 *
 * Preço do próximo lote = PRECO_DO_SEGUNDO_LOTE x ((lotes que você tem + FOLGA) / (1 + FOLGA)) ^ SUBIDA
 *
 * É potência de propósito, e não "tantos por cento a mais": o preço sobe sempre, mas cada vez mais
 * devagar em proporção, e a fazenda não trava.
 *
 * - PRECO_DO_SEGUNDO_LOTE: pesa em todos por igual. É exatamente o preço da primeira compra.
 * - SUBIDA_DO_LOTE: pesa nos lotes de longe.
 * - FOLGA_DO_COMECO: suaviza só os primeiros. Com 0, o 3º lote custaria 3,2 vezes o 2º; com 0,95,
 *   custa 2 vezes. Sem ela o distraído empaca no 3º; com muita, o aplicado dispara.
 */
export const PRECO_DO_SEGUNDO_LOTE = 580;
export const SUBIDA_DO_LOTE = 1.7;
export const FOLGA_DO_COMECO = 0.95;
