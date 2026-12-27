import {
  CULTURAS,
  chaveDoLote,
  type ChaveLote,
  type EnderecoLote,
  type Estado,
  type IdCultura,
  type Lote,
  type NiveisDasMelhorias,
} from '../src/contratos';
import { APLICADO, type Perfil } from './perfis';
import { jogar } from './robo';
import { regrasDoRobo as regras } from './tabela';

/**
 * MOMENTO DE CADA CULTURA
 *
 * Joga a mesma situação três vezes, uma com cada cultura, e compara o lucro por minuto com a mão na
 * massa. Se uma cultura ganhar em todas, as outras viraram enfeite.
 */
export interface Situacao {
  readonly nome: string;
  readonly perfil: Perfil;
  readonly inicio: Estado;
  readonly minutos: number;
  readonly sessoes?: { readonly joga: number; readonly fora: number };
}

const COMECO = Date.UTC(2026, 0, 1);

/** Fazenda com `lotes` lotes já preparados, em fila para baixo. */
function fazenda(lotes: number, melhorias: NiveisDasMelhorias, moedas: number): Estado {
  const estado = regras.estadoInicial(1, COMECO);
  const prontos: Record<ChaveLote, Lote> = {};
  for (let y = 0; y < lotes; y++) {
    const endereco: EnderecoLote = { x: 0, y };
    const lote = regras.lote(estado, endereco);
    prontos[chaveDoLote(endereco)] = {
      ...lote,
      dono: true,
      quadrados: lote.quadrados.map(() => ({ chao: 'preparado', tralha: null, planta: null })),
    };
  }
  return { ...estado, moedas, melhorias, lotes: prontos };
}

const nivel = (mao: number, cesto: number, regador: number): NiveisDasMelhorias => ({ mao, cesto, regador });

export const SITUACOES: readonly Situacao[] = [
  { nome: 'começo, com 25 moedas', perfil: APLICADO, inicio: fazenda(1, nivel(0, 0, 0), 25), minutos: 3 },
  { nome: 'jogando, 1 lote, mão 1x1', perfil: APLICADO, inicio: fazenda(1, nivel(0, 1, 0), 5000), minutos: 12 },
  { nome: 'jogando, 1 lote, mão 2x2', perfil: APLICADO, inicio: fazenda(1, nivel(3, 4, 1), 5000), minutos: 12 },
  { nome: 'jogando, 2 lotes, mão 3x3', perfil: APLICADO, inicio: fazenda(2, nivel(6, 10, 2), 9000), minutos: 12 },
  { nome: 'jogando, 1 lote, mão 5x5', perfil: APLICADO, inicio: fazenda(1, nivel(12, 20, 4), 9000), minutos: 12 },
  { nome: 'jogando, 12 lotes, mão 3x3', perfil: APLICADO, inicio: fazenda(12, nivel(6, 10, 2), 50_000), minutos: 20 },
  {
    nome: 'entra 2 min, sai 10 min',
    perfil: APLICADO,
    inicio: fazenda(2, nivel(3, 6, 1), 9000),
    minutos: 72,
    sessoes: { joga: 120, fora: 600 },
  },
];

/** Lucro por minuto JOGADO (o tempo com o jogo fechado não conta), plantando só `soCultura`. */
function render(s: Situacao, soCultura: IdCultura, rega = s.perfil.rega): number {
  const { inicio, minutos } = s;
  const jogado = s.sessoes ? s.sessoes.joga / (s.sessoes.joga + s.sessoes.fora) : 1;
  const p = jogar({
    regras,
    perfil: { ...s.perfil, rega },
    inicio,
    minutos,
    soCultura,
    semente: 1,
    semCompras: true,
    ...(s.sessoes && { sessoes: s.sessoes }),
  });
  return (p.fortuna - inicio.moedas) / (minutos * jogado);
}

export interface Comparacao {
  readonly lucros: Readonly<Record<IdCultura, number>>;
  readonly melhor: IdCultura;
  /** Quanto a mais rende a melhor cultura para quem rega: 0,1 = dez por cento. */
  readonly ganhoDaRega: number;
}

export function comparar(s: Situacao): Comparacao {
  const lucros = Object.fromEntries(CULTURAS.map((c) => [c, render(s, c)])) as Record<IdCultura, number>;
  const melhor = CULTURAS.reduce((a, b) => (lucros[b] > lucros[a] ? b : a));
  return { lucros, melhor, ganhoDaRega: lucros[melhor] / render(s, melhor, false) - 1 };
}
