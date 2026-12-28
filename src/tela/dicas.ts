import type { Evento, IdFerramenta } from '../contratos';

/**
 * DICAS
 *
 * Uma frase curta quando ela serve, e só até o jogador fazer aquilo uma vez. Não há ordem obrigatória:
 * cada dica olha a fazenda como está. Quem vende antes de regar nunca é mandado voltar para regar.
 */
export interface Momento {
  readonly ferramenta: IdFerramenta;
  readonly temMato: boolean;
  /** Quadrados limpos que ainda não foram preparados. */
  readonly limpos: number;
  /** Limpos nesta sessão, por qualquer jeito. */
  readonly jaLimpou: number;
  readonly temCanteiroVazio: boolean;
  readonly temPlantaSeca: boolean;
  readonly temPronta: boolean;
  readonly noCesto: number;
  readonly cestoCheio: boolean;
  readonly podeComprarLote: boolean;
  readonly podeMelhorar: boolean;
  readonly comDedo: boolean;
  readonly temOvo: boolean;
  readonly podeComprarPedaco: boolean;
  readonly podeAumentarCasa: boolean;
}

export type IdDica = 'vender' | 'cesto' | 'lote' | 'melhorar' | 'regador' | 'semente' | 'enxada' | 'doisDedos' | 'botaoDireito' | 'foice' | 'tocar' | 'ovo' | 'pedaco' | 'casa';
/** O botão que balança junto com a dica. */
export type AlvoDaDica = IdFerramenta | 'vender' | 'melhorar';

export interface Dica {
  readonly id: IdDica;
  readonly texto: string;
  readonly alvo?: AlvoDaDica;
  /** Informa, mas não pede nada: basta ter aparecido uma vez. */
  readonly soAviso?: boolean;
  serve(m: Momento): boolean;
}

/** A primeira que servir é a que aparece. O mais adiantado vem antes. */
export const DICAS: readonly Dica[] = [
  { id: 'ovo', texto: 'Tem ovo no ninho! Toque nele', serve: (m) => m.temOvo },
  { id: 'pedaco', texto: 'Já dá para comprar mais um pedaço. Toque na placa', serve: (m) => m.podeComprarPedaco },
  { id: 'casa', texto: 'Já dá para aumentar a casa', alvo: 'melhorar', serve: (m) => m.podeAumentarCasa },
  { id: 'vender', texto: 'Toque em Vender para levar à caminhonete', alvo: 'vender', serve: (m) => m.cestoCheio || (m.noCesto > 0 && !m.temPronta) },
  { id: 'cesto', texto: 'Está pronta! Pegue o cesto e colha', alvo: 'cesto', serve: (m) => m.temPronta && m.ferramenta !== 'cesto' && !m.cestoCheio },
  { id: 'lote', texto: 'Já dá para comprar um lote vizinho. Toque nele com a mão livre', alvo: 'livre', serve: (m) => m.podeComprarLote },
  { id: 'melhorar', texto: 'Já dá para comprar uma melhoria', alvo: 'melhorar', serve: (m) => m.podeMelhorar },
  { id: 'regador', texto: 'Regue, que cresce mais rápido', alvo: 'regador', serve: (m) => m.temPlantaSeca && m.ferramenta !== 'regador' },
  { id: 'semente', texto: 'Canteiro pronto. Escolha uma semente', alvo: 'semente', serve: (m) => m.temCanteiroVazio && m.ferramenta !== 'semente' },
  { id: 'enxada', texto: 'Chão limpo. Prepare a terra com a enxada', alvo: 'enxada', serve: (m) => m.limpos >= 4 && m.ferramenta !== 'enxada' },
  { id: 'doisDedos', texto: 'Para andar pelo mapa, use dois dedos', soAviso: true, serve: (m) => m.comDedo && m.ferramenta !== 'livre' && m.jaLimpou >= 8 },
  { id: 'botaoDireito', texto: 'Para andar pelo mapa, arraste com o botão direito', soAviso: true, serve: (m) => !m.comDedo && m.ferramenta !== 'livre' && m.jaLimpou >= 8 },
  { id: 'foice', texto: 'Com a foice, arraste e limpe vários', alvo: 'foice', serve: (m) => m.temMato && m.jaLimpou >= 1 && m.ferramenta === 'livre' },
  { id: 'tocar', texto: 'Pegue a foice e arraste no mato', alvo: 'foice', serve: (m) => m.temMato && m.jaLimpou === 0 && m.ferramenta !== 'foice' },
];

export function escolherDica(m: Momento, feitas: ReadonlySet<string>): Dica | null {
  return DICAS.find((d) => !feitas.has(d.id) && d.serve(m)) ?? null;
}

/** O que o jogador acabou de mostrar que sabe. */
export function aprendidas(eventos: readonly Evento[], ferramenta: IdFerramenta): IdDica[] {
  const lista: IdDica[] = [];
  for (const { tipo } of eventos) {
    if (tipo === 'limpou') lista.push('tocar', ...(ferramenta === 'foice' ? (['foice'] as const) : []));
    if (tipo === 'preparou') lista.push('enxada');
    if (tipo === 'plantou') lista.push('semente');
    if (tipo === 'regou') lista.push('regador');
    if (tipo === 'colheu') lista.push('cesto');
    if (tipo === 'caminhoneteSaiu') lista.push('vender');
    if (tipo === 'recolheuOvos') lista.push('ovo');
    if (tipo === 'comprouQuarto') lista.push('pedaco');
    if (tipo === 'melhorouCasa') lista.push('casa');
    if (tipo === 'comprouLote') lista.push('lote');
    if (tipo === 'comprouMelhoria') lista.push('melhorar');
  }
  return lista;
}
