import {
  CHAOS,
  CULTURAS,
  ErroDeProgresso,
  MELHORIAS,
  NIVEIS_DA_CASA,
  PRODUTOS,
  QUADRADOS_NO_LOTE,
  QUARTOS,
  RACOES,
  TRALHAS,
  comoTempoDeJogo,
  eEstrada,
  quadradoDoIndice,
  type ChaveLote,
  type Estado,
  type Galinha,
  type Galinheiro,
  type Lote,
  type NiveisDasMelhorias,
  type Quadrado,
  type QuartosDoJogador,
  type Viagem,
} from '../contratos';
import { DADOS_DAS_CULTURAS } from '../dados';
import type { FormatoDeProgresso, ProgressoBruto } from './formato';

/**
 * VERSÃO 2 do progresso salvo. A 1 não tinha `quartos`, `casa`, `galinheiro` nem `viagem`; o resto é igual.
 *
 * Estes tipos descrevem o que JÁ ESTÁ guardado no aparelho de alguém. Depois de publicada, a
 * versão não muda mais: mudança no `Estado` pede uma versão nova (ver LEIAME.md).
 */
interface CabecalhoV2 {
  semente: number;
  relogio: { ultimaHora: number; ajuste: number };
  moedas: number;
  cesto: Record<string, number>;
  sementes: Record<string, number>;
  melhorias: Record<string, number>;
  /** Na ordem dos quartos: 0, 1, 2, 3. */
  quartos: boolean[];
  casa: number;
  galinheiro: { arrumado: boolean; galinhas: GalinhaV2[]; ovosGuardados: number };
  /** `null`: a caminhonete está na porteira. */
  viagem: { saiuEm: number; itens: Record<string, number>; moedas: number } | null;
}

/** Sem `comeu`: está com fome. */
interface GalinhaV2 {
  comeu?: { racao: string; quando: number };
}

interface LoteV2 {
  dono: boolean;
  /** Quadrados diferentes entre si... */
  tipos: QuadradoV2[];
  /** ...e qual deles está em cada uma das 144 posições. */
  mapa: number[];
}

interface QuadradoV2 {
  chao: string;
  tralha?: string;
  planta?: { cultura: string; plantadaEm: number; regadaEm?: number };
}

export const FORMATO_V2: FormatoDeProgresso = {
  versao: 2,
  conversoes: {
    // Quem já jogava tinha o lote inteiro e plantava milho: continua assim, na casa maior.
    1: ({ cabecalho, lotes }) => {
      const antes = cabecalho as Omit<CabecalhoV2, 'quartos' | 'casa' | 'galinheiro' | 'viagem'>;
      const { livres, devolvido } = abrirAEstrada(lotes);
      return {
        cabecalho: {
          ...antes,
          moedas: antes.moedas + devolvido,
          quartos: [true, true, true, true],
          casa: 3,
          galinheiro: { arrumado: false, galinhas: [], ovosGuardados: 0 },
          viagem: null,
        } satisfies CabecalhoV2,
        lotes: livres,
      };
    },
  },

  guardarCabecalho(estado: Estado): CabecalhoV2 {
    const { semente, relogio, moedas, cesto, sementes, melhorias, lotes: _lotes, ...novos } = estado;
    const { quartos, casa, galinheiro, viagem, ...sobrou } = novos;
    // Campo novo no Estado não compila aqui: sem isto, ele seria perdido ao salvar, em silêncio.
    sobrou satisfies Record<string, never>;
    return {
      semente,
      relogio: { ...relogio },
      moedas,
      cesto: { ...cesto },
      sementes: { ...sementes },
      melhorias: { ...melhorias },
      quartos: [...quartos],
      casa,
      galinheiro: {
        arrumado: galinheiro.arrumado,
        galinhas: galinheiro.galinhas.map(({ comeu }) => (comeu ? { comeu: { ...comeu } } : {})),
        ovosGuardados: galinheiro.ovosGuardados,
      },
      viagem: viagem && { ...viagem, itens: { ...viagem.itens } },
    };
  },

  guardarLote(lote: Lote): LoteV2 {
    const tipos: QuadradoV2[] = [];
    const posicoes = new Map<string, number>();
    const mapa = lote.quadrados.map((quadrado) => {
      const salvo = guardarQuadrado(quadrado);
      const texto = JSON.stringify(salvo);
      let posicao = posicoes.get(texto);
      if (posicao === undefined) {
        posicao = tipos.push(salvo) - 1;
        posicoes.set(texto, posicao);
      }
      return posicao;
    });
    return { dono: lote.dono, tipos, mapa };
  },

  abrir(progresso: ProgressoBruto): Estado {
    const c = objeto(progresso.cabecalho, 'cabecalho');
    const relogio = objeto(c['relogio'], 'relogio');
    const lotes: Record<ChaveLote, Lote> = {};
    for (const [chave, lote] of Object.entries(progresso.lotes)) lotes[chave as ChaveLote] = abrirLote(chave, lote);
    return {
      semente: inteiro(c['semente'], 'semente', 0, 2 ** 32 - 1),
      relogio: { ultimaHora: numero(relogio['ultimaHora'], 'ultimaHora'), ajuste: numero(relogio['ajuste'], 'ajuste') },
      moedas: inteiro(c['moedas'], 'moedas'),
      cesto: abrirQuantidades(PRODUTOS, c['cesto'], 'cesto'),
      sementes: abrirQuantidades(CULTURAS, c['sementes'], 'sementes'),
      melhorias: abrirMelhorias(c['melhorias']),
      quartos: abrirQuartos(c['quartos']),
      casa: NIVEIS_DA_CASA.find((n) => n === c['casa']) ?? falhar('casa'),
      galinheiro: abrirGalinheiro(c['galinheiro']),
      viagem: abrirViagem(c['viagem']),
      lotes,
    };
  },
};

/** A estrada passou a existir: o que estava na faixa dela sai, e a semente de cada planta volta em moedas. */
function abrirAEstrada(lotes: ProgressoBruto['lotes']): { livres: ProgressoBruto['lotes']; devolvido: number } {
  let devolvido = 0;
  const livres = Object.fromEntries(
    Object.entries(lotes).map(([chave, salvo]) => {
      const [x, y] = chave.split(',').map(Number) as [number, number];
      const faixa = Array.from({ length: QUADRADOS_NO_LOTE }, (_, i) => i).filter((i) => eEstrada(quadradoDoIndice({ x, y }, i)));
      const lote = salvo as LoteV2;
      if (faixa.length === 0 || !Array.isArray(lote?.mapa) || !Array.isArray(lote.tipos)) return [chave, salvo];
      const mapa = [...lote.mapa];
      for (const i of faixa) {
        const cultura = lote.tipos[mapa[i]!]?.planta?.cultura;
        if (cultura) devolvido += DADOS_DAS_CULTURAS[umDe(CULTURAS, cultura, chave)].semente;
        mapa[i] = lote.tipos.length;
      }
      return [chave, { ...lote, tipos: [...lote.tipos, { chao: 'limpo' }], mapa }];
    }),
  );
  return { livres, devolvido };
}

function guardarQuadrado({ chao, tralha, planta }: Quadrado): QuadradoV2 {
  return {
    chao,
    ...(tralha && { tralha: tralha.tipo }),
    ...(planta && {
      planta: {
        cultura: planta.cultura,
        plantadaEm: planta.plantadaEm,
        ...(planta.regadaEm !== null && { regadaEm: planta.regadaEm }),
      },
    }),
  };
}

function abrirLote(chave: string, salvo: unknown): Lote {
  const onde = `lote ${chave}`;
  const endereco = /^(-?\d+),(-?\d+)$/.exec(chave);
  const x = inteiro(Number(endereco?.[1]), onde, -Number.MAX_SAFE_INTEGER);
  const y = inteiro(Number(endereco?.[2]), onde, -Number.MAX_SAFE_INTEGER);

  const lote = objeto(salvo, onde);
  const tipos = lista(lote['tipos'], onde).map((tipo) => abrirQuadrado(tipo, onde));
  const mapa = lista(lote['mapa'], onde);
  if (mapa.length !== QUADRADOS_NO_LOTE) falhar(`${onde}: ${mapa.length} quadrados`);
  if (typeof lote['dono'] !== 'boolean') falhar(`${onde}: dono`);
  return {
    x,
    y,
    dono: lote['dono'],
    quadrados: mapa.map((posicao) => tipos[posicao as number] ?? falhar(`${onde}: quadrado sem tipo`)),
  };
}

function abrirQuadrado(salvo: unknown, onde: string): Quadrado {
  const q = objeto(salvo, onde);
  const planta = q['planta'] === undefined ? null : objeto(q['planta'], onde);
  return {
    chao: umDe(CHAOS, q['chao'], onde),
    tralha: q['tralha'] === undefined ? null : { tipo: umDe(TRALHAS, q['tralha'], onde) },
    planta: planta && {
      cultura: umDe(CULTURAS, planta['cultura'], onde),
      plantadaEm: comoTempoDeJogo(numero(planta['plantadaEm'], onde)),
      regadaEm: planta['regadaEm'] === undefined ? null : comoTempoDeJogo(numero(planta['regadaEm'], onde)),
    },
  };
}

function abrirQuantidades<T extends string>(
  ids: readonly T[],
  salvo: unknown,
  onde: string,
): Readonly<Partial<Record<T, number>>> {
  const pares = Object.entries(objeto(salvo, onde));
  return Object.fromEntries(pares.map(([id, n]) => [umDe(ids, id, onde), inteiro(n, onde)])) as Partial<Record<T, number>>;
}

function abrirQuartos(salvo: unknown): QuartosDoJogador {
  const quartos = lista(salvo, 'quartos');
  if (quartos.length !== QUARTOS.length || !quartos.every((q) => typeof q === 'boolean')) falhar('quartos');
  return quartos as unknown as QuartosDoJogador;
}

function abrirGalinheiro(salvo: unknown): Galinheiro {
  const g = objeto(salvo, 'galinheiro');
  return {
    arrumado: typeof g['arrumado'] === 'boolean' ? g['arrumado'] : falhar('galinheiro: arrumado'),
    galinhas: lista(g['galinhas'], 'galinhas').map(abrirGalinha),
    ovosGuardados: inteiro(g['ovosGuardados'], 'ovosGuardados'),
  };
}

function abrirViagem(salvo: unknown): Viagem | null {
  if (salvo === null) return null;
  const v = objeto(salvo, 'viagem');
  return {
    saiuEm: comoTempoDeJogo(numero(v['saiuEm'], 'viagem')),
    itens: abrirQuantidades(PRODUTOS, v['itens'], 'viagem'),
    moedas: inteiro(v['moedas'], 'viagem'),
  };
}

function abrirGalinha(salvo: unknown): Galinha {
  const { comeu } = objeto(salvo, 'galinha');
  if (comeu === undefined) return { comeu: null };
  const refeicao = objeto(comeu, 'galinha');
  return {
    comeu: {
      racao: umDe(RACOES, refeicao['racao'], 'galinha'),
      quando: comoTempoDeJogo(numero(refeicao['quando'], 'galinha')),
    },
  };
}

/** Melhoria que ainda não existia quando foi salvo começa no nível 0. */
function abrirMelhorias(salvo: unknown): NiveisDasMelhorias {
  const niveis = objeto(salvo, 'melhorias');
  for (const id of Object.keys(niveis)) umDe(MELHORIAS, id, 'melhorias');
  return Object.fromEntries(
    MELHORIAS.map((id) => [id, inteiro(niveis[id] ?? 0, 'melhorias')]),
  ) as unknown as NiveisDasMelhorias;
}

function falhar(detalhe: string): never {
  throw new ErroDeProgresso('ilegivel', `Progresso com defeito em ${detalhe}`);
}

function objeto(valor: unknown, onde: string): Record<string, unknown> {
  if (typeof valor !== 'object' || valor === null || Array.isArray(valor)) falhar(onde);
  return valor as Record<string, unknown>;
}

function lista(valor: unknown, onde: string): unknown[] {
  return Array.isArray(valor) ? valor : falhar(onde);
}

function numero(valor: unknown, onde: string): number {
  return typeof valor === 'number' && Number.isFinite(valor) ? valor : falhar(onde);
}

function inteiro(valor: unknown, onde: string, minimo = 0, maximo = Number.MAX_SAFE_INTEGER): number {
  const n = numero(valor, onde);
  return Number.isInteger(n) && n >= minimo && n <= maximo ? n : falhar(onde);
}

function umDe<T extends string>(opcoes: readonly T[], valor: unknown, onde: string): T {
  return opcoes.includes(valor as T) ? (valor as T) : falhar(`${onde}: "${String(valor)}" não existe`);
}
