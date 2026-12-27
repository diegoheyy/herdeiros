import { gerarLote } from '../src/mundo/gerador';
import { criarRegras } from '../src/regras';
import type { Perfil } from './perfis';
import { jogar, type Partida } from './robo';

export const regrasDoRobo = criarRegras({ gerarLote });
export const regrasNovas = criarRegras({ gerarLote, comecoNovo: true });
/** Quinze partidas por perfil, para um sorteio de sorte não decidir nada. */
export const SEMENTES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15] as const;

export const partidas = (perfil: Perfil, minutos = 32): Partida[] =>
  SEMENTES.map((semente) => jogar({ regras: regrasDoRobo, perfil, semente, minutos }));

/** O começo novo se mede com mais partidas: na Junção, 15 passavam e 45 não. */
export const PARTIDAS_NOVAS = 60;

export const partidasNovas = (perfil: Perfil, comGalinhas = true, quantas = PARTIDAS_NOVAS, minutos = 36, primeira = 1): Partida[] =>
  Array.from({ length: quantas }, (_, i) =>
    jogar({ regras: regrasNovas, perfil, semente: primeira + i, minutos, comGalinhas }),
  );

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

/** Folga de 35% em volta do alvo, em minutos. */
const emVolta = (min: number): readonly [number, number] => [min * 0.65 * MIN, min * 1.35 * MIN];
const alvoDe = (min: number) => ({
  alvo: `${min} min (${(min * 0.65).toFixed(1)} a ${(min * 1.35).toFixed(1)})`,
  unidade: 'min' as const,
  faixa: emVolta(min),
});

/** Os tempos do começo novo, na ordem de `docs/ETAPA-1-AJUSTES.md`. Não contam o tutorial. */
export const LINHAS_NOVAS: readonly Linha[] = [
  { nome: 'primeira colheita', alvo: 'menos de 1 min', unidade: 's', faixa: [0, 60], medir: (p) => nunca(p.primeiraColheita) },
  { nome: 'primeira venda', alvo: 'menos de 2 min', unidade: 's', faixa: [0, 120], medir: (p) => nunca(p.primeiraVenda) },
  { nome: 'primeiro ovo recolhido', ...alvoDe(3), medir: (p) => nunca(p.primeiroOvo) },
  { nome: 'segundo quarto do lote', ...alvoDe(3), medir: (p) => nunca(p.quartos[1]) },
  { nome: 'casinha', ...alvoDe(6), medir: (p) => nunca(p.casas[0]) },
  { nome: 'lote inteiro', ...alvoDe(9), medir: (p) => nunca(p.quartos[3]) },
  { nome: 'casa com varanda', ...alvoDe(15), medir: (p) => nunca(p.casas[1]) },
  { nome: '2º lote', ...alvoDe(12), medir: (p) => nunca(p.lotes[1]) },
  { nome: '5º lote', ...alvoDe(24), medir: (p) => nunca(p.lotes[4]) },
  { nome: 'terceiro quarto', unidade: 'min', medir: (p) => nunca(p.quartos[2]) },
  { nome: '3º lote', unidade: 'min', medir: (p) => nunca(p.lotes[2]) },
  { nome: 'primeira melhoria', unidade: 'min', medir: (p) => nunca(p.primeiraMelhoria) },
  { nome: '2ª galinha', unidade: 'min', medir: (p) => nunca(p.galinhas[0]) },
  { nome: '4ª galinha', unidade: 'min', medir: (p) => nunca(p.galinhas[2]) },
  { nome: 'refeições', unidade: 'moedas', medir: (p) => p.refeicoes },
  { nome: 'lucro das galinhas', unidade: 'moedas', medir: (p) => p.lucroDasGalinhas },
  { nome: 'parte do lucro que é ovo, %', unidade: 'moedas', medir: (p) => (100 * p.lucroDasGalinhas) / p.lucroPorMinuto.reduce((a, b) => a + b, 0) },
  { nome: 'moedas/min, 0 a 5 min', unidade: 'moedas', medir: (p) => lucro(p, 0, 5) },
  { nome: 'moedas/min, 5 a 10 min', unidade: 'moedas', medir: (p) => lucro(p, 5, 10) },
  { nome: 'moedas/min, 10 a 20 min', unidade: 'moedas', medir: (p) => lucro(p, 10, 20) },
  { nome: 'maior espera até 10 min', alvo: 'até 30 s', unidade: 's', faixa: [0, 30], medir: (p) => maiorEspera(p, 600) },
  { nome: 'ajudas da vizinha', unidade: 'moedas', medir: (p) => p.vizinha },
];

export function escreverLinha(linha: Linha, partidas: readonly Partida[]): string {
  const valores = partidas.map(linha.medir).sort((a, b) => a - b);
  const texto = (n: number) =>
    linha.unidade === 'min' ? (n / MIN).toFixed(1) : n.toFixed(0);
  const unidade = linha.unidade === 'moedas' ? '' : ` ${linha.unidade}`;
  // Um em cada dez fica fora de cada ponta: a partida mais sortuda e a mais azarada não dizem nada.
  const parte = (p: number) => texto(valores[Math.min(valores.length - 1, Math.floor(valores.length * p))]!);
  return `${parte(0.5)}${unidade} (${parte(0.1)} a ${parte(0.9)})`;
}

/** Uma partida longa só, até tantos lotes ou 60 horas de jogo. */
export const projecao = (perfil: Perfil, ateLotes: number): Partida =>
  jogar({ regras: regrasNovas, perfil, semente: 1, minutos: 60 * 60, ateLotes, comGalinhas: true });
