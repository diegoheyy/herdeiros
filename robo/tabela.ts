import type { Estado } from '../src/contratos';
import { gerarLote } from '../src/mundo/gerador';
import { criarRegras } from '../src/regras';
import { PERFIS, type Perfil } from './perfis';
import { jogar, type Partida } from './robo';

export const regrasNovas = criarRegras({ gerarLote });
/** Muitas partidas, para um sorteio de sorte não decidir nada: na Junção, 15 passavam e 45 não. */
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

/** Uma medida da tabela. `faixa` é o que o teste cobra. */
export interface Linha {
  readonly nome: string;
  readonly alvo?: string;
  readonly unidade: 's' | 'min' | 'moedas';
  readonly faixa?: readonly [de: number, ate: number];
  readonly medir: (p: Partida) => number;
}

const MIN = 60;
const nunca = (n: number | null | undefined) => n ?? Infinity;



/** Folga de 35% em volta do alvo, em minutos. */
const emVolta = (min: number): readonly [number, number] => [min * 0.65 * MIN, min * 1.35 * MIN];
const alvoDe = (min: number) => ({
  alvo: `${min} min (${(min * 0.65).toFixed(1)} a ${(min * 1.35).toFixed(1)})`,
  unidade: 'min' as const,
  faixa: emVolta(min),
});

/** Os tempos do começo, na ordem de `docs/ETAPA-1-AJUSTES.md`. Não contam o tutorial. */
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

export const regrasEtapa2 = criarRegras({ gerarLote, etapa2: true });
export const PARTIDAS_ETAPA2 = 10;
/** Os tempos da Etapa 2 contam a partir da casa com varanda, que é quando ela abre. */
const depoisDaCasa = (p: Partida, quando: number | undefined | null) => nunca(quando) - nunca(p.casas[1]);

export const partidasEtapa2 = (perfil: Perfil, quantas = PARTIDAS_ETAPA2, minutos = 130): Partida[] =>
  Array.from({ length: quantas }, (_, i) =>
    jogar({ regras: regrasEtapa2, perfil, semente: 1 + i, minutos, comGalinhas: true }),
  );

/** Parte das compras em que a 2ª opção se paga em até o dobro do tempo da melhor. */
export const parteBoa = (p: Partida, lista = p.escolhas): number => (100 * lista.filter((r) => r <= 2).length) / Math.max(1, lista.length);

/** A fazenda de verdade em `testes/progressos/etapa-1.json`: 8 lotes e todas as melhorias no máximo. */
export function noMaximo(perfil: Perfil, inicio: Estado, minutos = 60): Partida {
  return jogar({ regras: regrasEtapa2, perfil, inicio, semente: 1, minutos, comGalinhas: true });
}

export const LINHAS_ETAPA2: readonly Linha[] = [
  { nome: 'primeiro pedido entregue', ...alvoDe(5), medir: (p) => depoisDaCasa(p, p.primeiroPedido) },
  { nome: 'primeira licença', ...alvoDe(8), medir: (p) => depoisDaCasa(p, p.licencas[0]) },
  { nome: '5 culturas', ...alvoDe(25), medir: (p) => depoisDaCasa(p, p.licencas[1]) },
  { nome: '10 culturas', ...alvoDe(90), medir: (p) => depoisDaCasa(p, p.licencas[6]) },
  { nome: 'pedidos entregues', unidade: 'moedas', medir: (p) => p.pedidos },
  { nome: 'compras com 2 boas opções, %', alvo: '80 ou mais', unidade: 'moedas', medir: (p) => parteBoa(p) },
  { nome: 'idem, sem olhar o dinheiro, %', unidade: 'moedas', medir: (p) => parteBoa(p, p.escolhasNaLoja) },
  { nome: 'lotes no fim', unidade: 'moedas', medir: (p) => p.lotes.length },
];

/**
 * ETAPA 3: ajudantes. O jogo inteiro, com quem contrata assim que o dinheiro dá.
 */
export const regrasGente = criarRegras({ gerarLote, etapa2: true, etapa3: true });
export const PARTIDAS_GENTE = 20;

export const partidasGente = (perfil: Perfil, quantas = PARTIDAS_GENTE, minutos = 45): Partida[] =>
  Array.from({ length: quantas }, (_, i) =>
    jogar({ regras: regrasGente, perfil, semente: 1 + i, minutos, comGalinhas: true, comGente: true }),
  );

export const regrasBichos = criarRegras({ gerarLote, etapa2: true, etapa3: true, etapa4: true });
export const PARTIDAS_BICHOS = 20;
export const partidasBichos = (perfil: Perfil, quantas = PARTIDAS_BICHOS, minutos = 75): Partida[] =>
  Array.from({ length: quantas }, (_, i) =>
    jogar({ regras: regrasBichos, perfil, semente: 1 + i, minutos, comGalinhas: true, comGente: true, comBichos: true }),
  );
/** A mesma fazenda, a mesma terra: jogando 20 minutos com os bichos e sem eles. Devolve moedas por minuto. */
export function vinteComESem(perfil: Perfil, quantas = 6): { com: number; sem: number } {
  let [com, sem] = [0, 0];
  for (let semente = 1; semente <= quantas; semente++) {
    const pronta = partidasBichos(perfil, semente, 75).at(-1)!.estado;
    const { bichos: _, ...semBichos } = pronta;
    const joga = (inicio: Estado, comBichos: boolean) =>
      jogar({ regras: regrasBichos, perfil, inicio, minutos: 20, semente, semCompras: true, comGalinhas: true, comGente: true, comBichos });
    com += joga(pronta, true).fortuna - fortunaDe(pronta);
    sem += joga(semBichos, false).fortuna - fortunaDe(semBichos);
  }
  return { com: com / quantas / 20, sem: sem / quantas / 20 };
}
/** A mesma conta de `fortuna` do robô, para o ponto de partida. */
const fortunaDe = (e: Estado) => jogar({ regras: regrasBichos, perfil: PERFIS[0], inicio: e, minutos: 0, semente: 1 }).fortuna;

export const LINHAS_BICHOS: readonly Linha[] = [
  { nome: 'primeira caixa de abelha', ...alvoDe(25), medir: (p) => nunca(p.bichos.colmeia) },
  { nome: 'primeira vaca', ...alvoDe(35), medir: (p) => nunca(p.bichos.curral) },
  { nome: 'primeiro quadrado adubado', ...alvoDe(38), medir: (p) => nunca(p.bichos.adubo) },
  { nome: 'primeiro porco', ...alvoDe(55), medir: (p) => nunca(p.bichos.chiqueiro) },
];

export const LINHAS_GENTE: readonly Linha[] = [
  { nome: 'primeiro ajudante', ...alvoDe(8), medir: (p) => nunca(p.ajudantes[0]) },
  { nome: '3 ajudantes', ...alvoDe(20), medir: (p) => nunca(p.ajudantes[2]) },
  // Colher, plantar e vender: o terceiro fecha a roda, então é o mesmo momento e o mesmo alvo da linha de cima.
  { nome: 'um lote rodando sozinho', ...alvoDe(20), medir: (p) => nunca(p.ajudantes[2]) },
  { nome: 'casa com varanda', unidade: 'min', medir: (p) => nunca(p.casas[1]) },
  { nome: '5º lote', unidade: 'min', medir: (p) => nunca(p.lotes[4]) },
];

/**
 * Um lote pronto para plantar, três ajudantes (colher, plantar e vender) e ninguém tocando: quanto rende
 * por minuto e em quantos minutos cada contratação se paga.
 */
export function loteSozinho(cultura: 'alface' | 'cenoura', vendeAcimaDe = 80, minutos = 30) {
  const COMECO = Date.UTC(2026, 0, 1);
  let estado: Estado = { ...regrasGente.estadoInicial(1, COMECO), quartos: [true, true, true, true], casa: 3, moedas: 100_000 };
  const lote = estado.lotes['0,0']!;
  estado = { ...estado, lotes: { '0,0': { ...lote, quadrados: lote.quadrados.map(() => ({ chao: 'preparado', tralha: null, planta: null })) } } };
  let gasto = 0;
  (['colher', 'plantar', 'vender'] as const).forEach((funcao, ajudante) => {
    gasto += regrasGente.situacaoDaGente(estado)!.precoDoAjudante!;
    estado = regrasGente.aplicar(estado, { tipo: 'contratar', em: COMECO }).estado;
    estado = regrasGente.aplicar(estado, { tipo: 'darFuncao', em: COMECO, ajudante, funcao, ...(funcao === 'plantar' && { cultura }), ...(funcao === 'vender' && { vendeAcimaDe }) }).estado;
  });
  const antes = estado.moedas;
  const fim = regrasGente.aplicar(estado, { tipo: 'passarTempo', em: COMECO + minutos * 60_000 }).estado;
  const guardado = Object.entries({ ...fim.cesto, ...fim.negocio?.paiol }).reduce(
    (s, [p, n]) => s + regrasGente.precoDeVenda(p as never) * n,
    0,
  );
  const porMinuto = (fim.moedas - antes + guardado + (fim.viagem?.moedas ?? 0)) / minutos;
  // Cada um dos três vale um terço da roda.
  return { porMinuto, porAjudante: porMinuto / 3, pagaEm: gasto / porMinuto };
}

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

/** A casa que continua crescendo: passa do tempo das outras linhas, por isso tem as suas partidas. */
export const MINUTOS_DA_CASA = 150;
export const LINHAS_CASA: readonly Linha[] = [
  { nome: 'sobrado (casa 4)', ...alvoDe(45), medir: (p) => nunca(p.casas[2]) },
  { nome: 'casarão e caminhão (casa 5)', ...alvoDe(75), medir: (p) => nunca(p.casas[3]) },
];
