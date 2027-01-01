import { NIVEL_DO_SOBRADO, type IdCultura } from '../contratos';

/**
 * PEDIDOS, PAIOL, PREÇO, NÍVEIS E LICENÇAS (Etapa 2)
 *
 * Só valem a partir da casa com varanda. Mexeu aqui, rode `npm run robo` e olhe a tabela da Etapa 2.
 */

export const VAGAS_NO_QUADRO = 3;
/** Do sobrado em diante o quadro tem mais um. */
export const vagasNoQuadro = (casa: number): number => VAGAS_NO_QUADRO + (casa >= NIVEL_DO_SOBRADO ? 1 : 0);
/** O pedido paga isto vezes a venda comum. */
export const PREMIO_DO_PEDIDO = 1.6;
export const SEGUNDOS_ATE_NOVO_PEDIDO = { entregue: 30, trocado: 120 } as const;
/** Na abertura, os vizinhos demoram um pouco a saber da casa nova: cada vaga chega nesta hora. */
export const SEGUNDOS_ATE_OS_PRIMEIROS: readonly number[] = [210, 240, 270];
/** Quantos produtos diferentes, no máximo. */
export const PRODUTOS_POR_PEDIDO = 3;
/** Unidades de cada produto: de `menor` a `menor + varia`, e `porNivelDoPaiol` a mais (em partes) a cada nível dele, até `ateONivel`. */
export const TAMANHO_DO_PEDIDO = { menor: 8, varia: 10, porNivelDoPaiol: 0.1, ateONivel: 60 } as const;
/** A experiência do pedido para de crescer aqui, para o paiol grande não disparar os níveis. */
export const UNIDADES_QUE_DAO_XP = 40;
/** Ovo sai devagar: pede bem menos. */
export const PARTE_DO_OVO_NO_PEDIDO = 0.25;

/** Até quanto do paiol fica guardado para os pedidos. O mais adiantado entra sempre, mesmo maior que isto. */
export const PARTE_DOS_PEDIDOS = 0.55;
/** Quanto do paiol, no total, quem vende deixa de ingrediente para as fábricas, além do que o jogador mandou guardar. */
export const PARTE_DAS_FABRICAS = 0.25;
/** Com fábrica, o que não é de pedido nunca toma este último pedaço: é por onde sai o que elas fazem. */
export const FOLGA_DO_PAIOL = 0.05;

export const PAIOL_NO_COMECO = 60;
export const PAIOL_POR_NIVEL = 40;
/** O paiol não tem nível máximo. Preço do próximo nível = PRECO x (1 + nível / PASSO) ^ POTENCIA */
export const PRECO_DO_PAIOL = 150;
export const PASSO_DO_PAIOL = 4;
export const POTENCIA_DO_PAIOL = 2;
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
/** Experiência total para chegar ao nível 2, 3, ... Cada um dá uma licença: são 8. */
export const XP_DOS_NIVEIS: readonly number[] = [550, 1800, 2800, 3800, 4800, 5800, 6800, 9000];
/** Quem já jogava começa com isto por lote além do primeiro e por nível de melhoria. */
export const XP_JA_CONQUISTADA = { porLote: 100, porMelhoria: 5 } as const;

/** Preço da 1ª, da 2ª, ... licença, qualquer que seja a cultura escolhida. */
export const PRECO_DAS_LICENCAS: readonly number[] = [300, 500, 800, 1200, 1700, 2300, 3000, 5000];

/** A ordem em que as culturas entram na escolha. */
export const ORDEM_DAS_LICENCAS: readonly IdCultura[] = ['tomate', 'batata', 'feijao', 'morango', 'abobora', 'trigo', 'cana', 'cafe'];

/** Vagas de galinha que a casa com varanda ganha a mais com os pedidos abertos. O preço segue subindo. */
export const VAGAS_A_MAIS_DE_GALINHA = 32;
/** Cada uma dessas custa só isto a mais que a anterior. */
export const SUBIDA_DA_GALINHA_A_MAIS = 0.05;
