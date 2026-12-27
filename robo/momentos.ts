import {
  CULTURAS,
  chaveDoLote,
  type ChaveLote,
  type EnderecoLote,
  type Estado,
  type IdCultura,
  type Lote,
  type NivelDaCasa,
  type NiveisDasMelhorias,
  type Regras,
  type QuartosDoJogador,
} from '../src/contratos';
import { APLICADO, type Perfil } from './perfis';
import { jogar } from './robo';
import { regrasNovas as regras } from './tabela';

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
  // As comparações são de uma fazenda já aberta: o lote inteiro e a casa que planta milho.
  const estado: Estado = { ...regras.estadoInicial(1, COMECO), quartos: [true, true, true, true], casa: 3 };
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
function render(regras: Regras, s: Situacao, soCultura: IdCultura, rega = s.perfil.rega): number {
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

export function comparar(s: Situacao, jogo: Regras = regras): Comparacao {
  const lucros = Object.fromEntries(CULTURAS.map((c) => [c, render(jogo, s, c)])) as Record<IdCultura, number>;
  const melhor = CULTURAS.reduce((a, b) => (lucros[b] > lucros[a] ? b : a));
  return { lucros, melhor, ganhoDaRega: lucros[melhor] / render(jogo, s, melhor, false) - 1 };
}

/**
 * QUANTO VALE CUIDAR DAS GALINHAS
 *
 * A mesma fazenda, com a terra pronta e sem comprar nada, jogada com e sem galinha. Conta tudo: a
 * comida que deixou de ser vendida e o tempo do dedo indo e voltando do galinheiro.
 */
export interface Criacao {
  readonly nome: string;
  readonly quartos: number;
  readonly casa: NivelDaCasa;
  readonly galinhas: number;
  readonly melhorias: NiveisDasMelhorias;
  readonly moedas: number;
}

export const CRIACOES: readonly Criacao[] = [
  { nome: 'barraco, 1 quarto, 1 galinha', quartos: 1, casa: 1, galinhas: 1, melhorias: nivel(0, 0, 0), moedas: 60 },
  { nome: 'casinha, 3 quartos, 4 galinhas', quartos: 3, casa: 2, galinhas: 4, melhorias: nivel(1, 1, 0), moedas: 200 },
  { nome: 'varanda, lote inteiro, 8 galinhas', quartos: 4, casa: 3, galinhas: 8, melhorias: nivel(3, 3, 1), moedas: 1500 },
];

export interface GanhoDaCriacao {
  readonly com: number;
  readonly sem: number;
  /** Quanto do lucro de quem cria veio dos ovos, já descontada a comida: 0,3 = trinta por cento. */
  readonly parte: number;
}

export function compararCriacao(c: Criacao, perfil: Perfil, sementes = 12, minutos = 12): GanhoDaCriacao {
  const pronta = fazenda(1, c.melhorias, c.moedas);
  const inicio: Estado = {
    ...pronta,
    casa: c.casa,
    quartos: [0, 1, 2, 3].map((q) => q < c.quartos) as unknown as QuartosDoJogador,
    galinheiro: { arrumado: true, galinhas: Array.from({ length: c.galinhas }, () => ({ comeu: null })), ovosGuardados: 0 },
  };
  let [com, sem, dosOvos] = [0, 0, 0];
  for (let semente = 1; semente <= sementes; semente++) {
    const jogando = (comGalinhas: boolean) =>
      jogar({ regras: regras, perfil, inicio, minutos, semente, semCompras: true, comGalinhas });
    const criando = jogando(true);
    com += criando.fortuna - inicio.moedas;
    dosOvos += criando.lucroDasGalinhas;
    sem += jogando(false).fortuna - inicio.moedas;
  }
  const vezes = sementes * minutos;
  return { com: com / vezes, sem: sem / vezes, parte: dosOvos / com };
}
