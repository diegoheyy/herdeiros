/** METAS DA FAZENDA (Etapa 7). */
/** Aparecem com a fazenda deste tamanho, depois dos pedidos. */
export const LOTES_PARA_AS_METAS = 4;
/** Quantos minutos do ritmo de agora pede cada uma: curta e média. */
export const MINUTOS_DA_META = { curta: 10, media: 60 } as const;
/** Um produto só não é a fazenda toda: pede esta parte do que ela rende. */
export const PARTE_DE_UM_PRODUTO = 0.15;
/** O prêmio, em minutos do ritmo de agora. Pequeno de propósito: quem move a fazenda é ela, e não a meta. */
export const PREMIO_DA_META = { curta: 1, media: 5, longa: 15 } as const;
/** Fazenda que ainda vende pouco conta como se rendesse isto por minuto. */
export const RITMO_MINIMO = 60;
/** Só se mede de novo depois deste tempo: um caminhão que acabou de chegar não engana a conta. */
export const MINUTOS_DA_MEDIDA = 15;
/** Uma noite de paiol cheio não derruba a meta seguinte mais que isto. */
export const RITMO_CAI_ATE = 0.5;
/** As longas pedem crescer esta parte do que já há, e pelo menos o mínimo. */
export const CRESCER = { parte: 0.1, lotes: 1, casa: 1, fabricas: 2, obras: 3 } as const;
