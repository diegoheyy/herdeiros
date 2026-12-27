import { repetir, sortear, type Acao, type Estado } from '../../src/contratos';
import { gerarLoteProvisorio } from '../../src/provisorio/gerador';
import { criarRegrasProvisorias } from '../../src/provisorio/regras';

export const regras = criarRegrasProvisorias({ gerarLote: gerarLoteProvisorio });
export const COMECO = Date.UTC(2026, 11, 26, 12);

/** Partida inventada, sempre igual: mexe em todo tipo de ação, inclusive as que são recusadas. */
export function partida(quantas: number, semente = 1): Acao[] {
  const dado = (assunto: number, i: number, lados: number) => Math.floor(sortear(semente, assunto, i) * lados);
  let em = COMECO;
  return Array.from({ length: quantas }, (_, i): Acao => {
    em += dado(1, i, 4000);
    const alvos = [{ x: dado(2, i, 5), y: dado(3, i, 5) }];
    const tipos = ['limpar', 'limpar', 'preparar', 'preparar', 'plantar', 'plantar', 'regar', 'colher', 'colher', 'colher', 'vender', 'comprarLote', 'comprarMelhoria', 'passarTempo'] as const;
    const tipo = tipos[dado(4, i, tipos.length)]!;
    switch (tipo) {
      case 'plantar':
        return { tipo, em, alvos, cultura: (['alface', 'alface', 'cenoura', 'milho'] as const)[dado(5, i, 4)]! };
      case 'comprarLote':
        return { tipo, em, lote: { x: dado(6, i, 5) - 2, y: dado(7, i, 5) - 2 } };
      case 'comprarMelhoria':
        return { tipo, em, melhoria: (['mao', 'cesto', 'regador'] as const)[dado(8, i, 3)]! };
      case 'vender':
      case 'passarTempo':
        return { tipo, em };
      default:
        return { tipo, em, alvos };
    }
  });
}

export function fazendaJogada(quantas = 3000): Estado {
  return repetir(regras, regras.estadoInicial(1, COMECO), partida(quantas));
}

export function congelar<T>(valor: T): T {
  if (typeof valor === 'object' && valor !== null && !Object.isFrozen(valor)) {
    Object.freeze(valor);
    Object.values(valor).forEach(congelar);
  }
  return valor;
}
