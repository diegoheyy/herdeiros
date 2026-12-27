import type { IdCultura } from '../contratos';

/**
 * PEDIDOS, PAIOL, PREÇO, NÍVEIS E LICENÇAS (Etapa 2)
 *
 * Só valem a partir da casa com varanda. Mexeu aqui, rode `npm run robo` e olhe a tabela da Etapa 2.
 */

export const VAGAS_NO_QUADRO = 3;
/** O pedido paga isto vezes a venda comum. */
export const PREMIO_DO_PEDIDO = 1.6;
export const SEGUNDOS_ATE_NOVO_PEDIDO = { entregue: 30, trocado: 120 } as const;
/** Na abertura, os vizinhos demoram um pouco a saber da casa nova: cada vaga chega nesta hora. */
export const SEGUNDOS_ATE_OS_PRIMEIROS: readonly number[] = [210, 240, 270];
/** Quantos produtos diferentes, no máximo. */
export const PRODUTOS_POR_PEDIDO = 3;
/** Unidades de cada produto: de `menor` a `menor + varia`, mais `porNivel` a cada nível. */
export const TAMANHO_DO_PEDIDO = { menor: 8, varia: 10, porNivel: 3 } as const;
/** Ovo sai devagar: pede bem menos. */
export const PARTE_DO_OVO_NO_PEDIDO = 0.25;

export const PAIOL_NO_COMECO = 60;
export const PAIOL_POR_NIVEL = 40;
export const NIVEIS_DO_PAIOL = 20;
export const PRECO_DO_PAIOL = 150;
export const SUBIDA_DO_PAIOL = 0.3;
/** A partir desta parte, a tela avisa. */
export const PAIOL_QUASE_CHEIO = 0.85;

/** Vender muito do mesmo produto baixa o preço até isto. */
export const PRECO_MINIMO = 0.7;
/** Unidades vendidas de uma vez (ou em seguida) para chegar ao preço mínimo. */
export const UNIDADES_ATE_O_MINIMO = 400;
/** Minutos para o preço voltar inteiro depois de chegar ao mínimo. */
export const MINUTOS_PARA_O_PRECO_VOLTAR = 10;
export const PRECO_NA_PROCURA = 1.3;

/** Experiência: um ponto a cada tantas unidades colhidas e a cada tantas moedas de venda. */
export const XP_A_CADA_COLHEITAS = 10;
export const MOEDAS_POR_XP = 200;
/** Cada pedido vale isto, mais um tanto por unidade. */
export const XP_DO_PEDIDO = 60;
export const XP_POR_UNIDADE_DO_PEDIDO = 2;
/** Experiência total para chegar ao nível 2, 3, ... Cada um dá uma licença: são 7. */
export const XP_DOS_NIVEIS: readonly number[] = [620, 1900, 3000, 4200, 5400, 6600, 7900];
/** Quem já jogava começa com isto por lote além do primeiro e por nível de melhoria. */
export const XP_JA_CONQUISTADA = { porLote: 100, porMelhoria: 5 } as const;

/** Preço da 1ª, da 2ª, ... licença, qualquer que seja a cultura escolhida. */
export const PRECO_DAS_LICENCAS: readonly number[] = [300, 500, 800, 1200, 1700, 2300, 3000];

/** A ordem em que as culturas entram na escolha. */
export const ORDEM_DAS_LICENCAS: readonly IdCultura[] = ['tomate', 'batata', 'feijao', 'morango', 'abobora', 'trigo', 'cana'];
