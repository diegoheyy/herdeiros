import { type Lote, type Quadrado, type Regras, type TempoDeJogo } from '../src/contratos';

/** O que um quadrado está pedindo. Planta crescendo não pede nada, a não ser água. */
export type Tarefa = 'limpar' | 'preparar' | 'plantar' | 'regar' | 'colher';

export function serve(regras: Regras, q: Quadrado, tarefa: Tarefa, agora: TempoDeJogo): boolean {
  switch (tarefa) {
    case 'limpar':
      return q.chao === 'mato' || q.tralha !== null;
    case 'preparar':
      return q.chao === 'limpo' && !q.tralha;
    case 'plantar':
      return q.chao === 'preparado' && !q.planta;
    case 'regar':
      // Molhar o que já está quase pronto não vale o gesto.
      return q.planta !== null && q.planta.regadaEm === null && regras.prontaEm(q.planta) - agora > 8000;
    case 'colher':
      return q.planta !== null && regras.prontaEm(q.planta) <= agora;
  }
}

/** Resumo de um lote. Fica guardado por objeto: lote que não mudou não é olhado de novo. */
export interface Resumo {
  readonly limpar: number;
  readonly preparar: number;
  readonly plantar: number;
  /** Quadrados prontos para plantar ou já plantados. */
  readonly canteiro: number;
  /** Só das plantas, em ordem: quando cada uma fica pronta. */
  readonly prontas: readonly number[];
  readonly semRega: readonly number[];
}

export function criarOlhar(regras: Regras): (lote: Lote) => Resumo {
  const vistos = new WeakMap<Lote, Resumo>();
  const zero = 0 as TempoDeJogo;
  return (lote) => {
    let resumo = vistos.get(lote);
    if (!resumo) {
      const conta = (tarefa: Tarefa) => lote.quadrados.filter((q) => serve(regras, q, tarefa, zero)).length;
      const plantas = lote.quadrados.flatMap((q) => (q.planta ? [q.planta] : []));
      const emOrdem = (lista: number[]) => lista.sort((a, b) => a - b);
      resumo = {
        limpar: conta('limpar'),
        preparar: conta('preparar'),
        plantar: conta('plantar'),
        canteiro: conta('plantar') + plantas.length,
        prontas: emOrdem(plantas.map((p) => regras.prontaEm(p))),
        semRega: emOrdem(plantas.filter((p) => p.regadaEm === null).map((p) => regras.prontaEm(p))),
      };
      vistos.set(lote, resumo);
    }
    return resumo;
  };
}

/** Quantos da lista em ordem são menores ou iguais a `limite`. */
export function ate(emOrdem: readonly number[], limite: number): number {
  let de = 0;
  let fim = emOrdem.length;
  while (de < fim) {
    const meio = (de + fim) >> 1;
    if (emOrdem[meio]! <= limite) de = meio + 1;
    else fim = meio;
  }
  return de;
}
