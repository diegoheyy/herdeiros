import type { IdFabrica, IdFeito, IdProduto } from '../contratos';

/** FÁBRICAS E MARCA (Etapa 6). Mexeu aqui, rode `npm run robo fabricas`. */

/** Uma fornada dura sempre isto; o que o nível aumenta é quanto sai dela. */
export const SEGUNDOS_DA_FORNADA = 40;
export const POR_FORNADA = 4;
export const POR_NIVEL_DA_FABRICA = 2;
export const NA_FILA = 6;
/** O que o jogador escolhe deixar no paiol. `null` é não usar. */
export const RESERVAS_DA_FABRICA = [0, 20, 50] as const;

export interface DadosDaFabrica {
  readonly preco: number;
  readonly receitas: readonly IdFeito[];
}

export const DADOS_DAS_FABRICAS: Readonly<Record<IdFabrica, DadosDaFabrica>> = {
  moinho: { preco: 12000, receitas: ['farinha', 'fuba'] },
  queijaria: { preco: 14000, receitas: ['queijo'] },
  engenho: { preco: 15000, receitas: ['acucar'] },
  cozinha: { preco: 19000, receitas: ['geleia', 'doce'] },
  forno: { preco: 25000, receitas: ['pao', 'bolo'] },
  torrefacao: { preco: 32000, receitas: ['torrado'] },
};
/** Preço do próximo nível = parte do preço da fábrica x (nível + 1) ^ potência. */
export const PARTE_DO_NIVEL_DA_FABRICA = 0.22;
export const POTENCIA_DA_FABRICA = 1.5;

/** Cada linha é um ingrediente; dentro dela, serve qualquer um. Uma vez faz uma unidade. */
export type Usa = readonly (readonly (readonly [produto: IdProduto, quanto: number])[])[];

/** A venda fica de 40% a 90% acima do que os ingredientes valem crus, contando desde a terra. */
export const RECEITAS: Readonly<Record<IdFeito, { readonly fabrica: IdFabrica; readonly venda: number; readonly usa: Usa }>> = {
  farinha: { fabrica: 'moinho', venda: 385, usa: [[['trigo', 2]]] },
  fuba: { fabrica: 'moinho', venda: 205, usa: [[['milho', 3]]] },
  queijo: { fabrica: 'queijaria', venda: 1200, usa: [[['leite', 2]]] },
  acucar: { fabrica: 'engenho', venda: 565, usa: [[['cana', 2]]] },
  geleia: { fabrica: 'cozinha', venda: 1060, usa: [[['morango', 4], ['laranja', 2]], [['acucar', 1]]] },
  doce: { fabrica: 'cozinha', venda: 1100, usa: [[['abobora', 3], ['banana', 2]], [['acucar', 1]]] },
  pao: { fabrica: 'forno', venda: 1250, usa: [[['farinha', 1]], [['ovo', 2]], [['acucar', 1]]] },
  bolo: { fabrica: 'forno', venda: 1230, usa: [[['fuba', 2]], [['leite', 1]]] },
  torrado: { fabrica: 'torrefacao', venda: 1390, usa: [[['cafe', 3]]] },
};

/** Do campo ao pote, na ordem em que aparecem no painel. O primeiro passo é o que vem da terra ou dos bichos. */
export const CADEIAS: readonly (readonly [IdProduto, ...IdFeito[]])[] = [
  ['trigo', 'farinha', 'pao'],
  ['milho', 'fuba', 'bolo'],
  ['cana', 'acucar', 'geleia'],
  ['cana', 'acucar', 'doce'],
  ['leite', 'queijo'],
  ['cafe', 'torrado'],
];

/** Vender com a marca: um ponto de fama a cada tantas moedas do preço comum. */
export const MOEDAS_POR_FAMA = 100;
/** O preço do que é feito sobe `passo` cada vez que a fama dobra: sempre mais, cada vez mais devagar. */
export const FAMA = { passo: 0.04, base: 500 } as const;
/** Quanto o pedido cresce junto: 2 é o dobro do que cresce o preço. */
export const PEDIDO_COM_FAMA = 2;
