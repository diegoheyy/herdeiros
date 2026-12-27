import { criarRegras } from '../src/regras';
import { gerarLoteProvisorio } from '../src/provisorio/gerador';
import type { Perfil } from './perfis';
import { jogar, type Partida } from './robo';

/** Trocar pelo de `src/mundo/gerador.ts` na Junção. */
export const regrasDoRobo = criarRegras({ gerarLote: gerarLoteProvisorio });
/** Quinze partidas por perfil, para um sorteio de sorte não decidir nada. */
export const SEMENTES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;

export const partidas = (perfil: Perfil, minutos = 32): Partida[] =>
  SEMENTES.map((semente) => jogar({ regras: regrasDoRobo, perfil, semente, minutos }));

export const maiorEspera = (p: Partida, ate: number) =>
  Math.max(0, ...p.esperas.filter((e) => e.de < ate).map((e) => e.dura));

/** A mesma pessoa, juntando tudo para lote. Tem de chegar depois, senão a melhoria é armadilha. */
export const semMelhorias = (perfil: Perfil): Perfil => ({ ...perfil, nome: `${perfil.nome} sem melhoria`, gostaDeMelhoria: 0 });

/** Lucro médio por minuto entre os minutos `de` e `ate`. */
export const lucro = (p: Partida, de: number, ate: number) =>
  p.lucroPorMinuto.slice(de, ate).reduce((a, b) => a + b, 0) / (ate - de);

/**
 * Uma medida da tabela. `faixa` é o que o teste cobra: folga de 25% no 2º lote e de 35% no 5º.
 *
 * O 5º pede mais folga porque o aplicado chega nele 1,9 vez mais depressa que o distraído, e 25% só
 * aceita até 1,67. Dava para caber, mas só com melhoria que não se paga ou milho ganhando sempre.
 */
export interface Linha {
  readonly nome: string;
  readonly alvo?: string;
  readonly unidade: 's' | 'min' | 'moedas';
  readonly faixa?: readonly [de: number, ate: number];
  readonly medir: (p: Partida) => number;
}

const MIN = 60;
const nunca = (n: number | null | undefined) => n ?? Infinity;

export const LINHAS: readonly Linha[] = [
  { nome: 'primeira limpeza', alvo: '5 s de mão', unidade: 's', faixa: [0, 10], medir: (p) => nunca(p.primeiraLimpeza) },
  { nome: 'primeira colheita', alvo: 'menos de 1 min', unidade: 's', faixa: [0, 60], medir: (p) => nunca(p.primeiraColheita) },
  { nome: 'primeira venda', alvo: 'menos de 2 min', unidade: 's', faixa: [0, 120], medir: (p) => nunca(p.primeiraVenda) },
  { nome: 'primeira melhoria', unidade: 'min', medir: (p) => nunca(p.primeiraMelhoria) },
  { nome: '2º lote', alvo: '6 min (4,5 a 7,5)', unidade: 'min', faixa: [4.5 * MIN, 7.5 * MIN], medir: (p) => nunca(p.lotes[1]) },
  { nome: '3º lote', unidade: 'min', medir: (p) => nunca(p.lotes[2]) },
  { nome: '4º lote', unidade: 'min', medir: (p) => nunca(p.lotes[3]) },
  { nome: '5º lote', alvo: '20 min (13 a 27)', unidade: 'min', faixa: [13 * MIN, 27 * MIN], medir: (p) => nunca(p.lotes[4]) },
  { nome: 'moedas/min, 0 a 5 min', unidade: 'moedas', medir: (p) => lucro(p, 0, 5) },
  { nome: 'moedas/min, 5 a 10 min', unidade: 'moedas', medir: (p) => lucro(p, 5, 10) },
  { nome: 'moedas/min, 10 a 20 min', unidade: 'moedas', medir: (p) => lucro(p, 10, 20) },
  { nome: 'moedas/min, 20 a 30 min', unidade: 'moedas', medir: (p) => lucro(p, 20, 30) },
  { nome: 'maior espera até 10 min', alvo: 'até 30 s', unidade: 's', faixa: [0, 30], medir: (p) => maiorEspera(p, 600) },
  { nome: 'maior espera até 30 min', unidade: 's', medir: (p) => maiorEspera(p, 1800) },
  { nome: 'ajudas da vizinha', unidade: 'moedas', medir: (p) => p.vizinha },
];

export function escreverLinha(linha: Linha, partidas: readonly Partida[]): string {
  const valores = partidas.map(linha.medir).sort((a, b) => a - b);
  const texto = (n: number) =>
    linha.unidade === 'min' ? (n / MIN).toFixed(1) : n.toFixed(0);
  const unidade = linha.unidade === 'moedas' ? '' : ` ${linha.unidade}`;
  return `${texto(valores[valores.length >> 1]!)}${unidade} (${texto(valores[0]!)} a ${texto(valores.at(-1)!)})`;
}

/** Uma partida longa só, até tantos lotes ou 60 horas de jogo. */
export const projecao = (perfil: Perfil, ateLotes: number): Partida =>
  jogar({ regras: regrasDoRobo, perfil, semente: 1, minutos: 60 * 60, ateLotes });
