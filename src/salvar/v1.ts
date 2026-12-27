import {
  CHAOS,
  CULTURAS,
  ErroDeProgresso,
  MELHORIAS,
  QUADRADOS_NO_LOTE,
  TRALHAS,
  comoTempoDeJogo,
  type ChaveLote,
  type Estado,
  type Lote,
  type NiveisDasMelhorias,
  type Quadrado,
  type Quantidades,
} from '../contratos';
import type { FormatoDeProgresso, ProgressoBruto } from './formato';

/**
 * VERSÃO 1 do progresso salvo.
 *
 * Estes tipos descrevem o que JÁ ESTÁ guardado no aparelho de alguém. Depois de publicada, a
 * versão não muda mais: mudança no `Estado` pede uma versão nova (ver LEIAME.md).
 */
interface CabecalhoV1 {
  semente: number;
  relogio: { ultimaHora: number; ajuste: number };
  moedas: number;
  cesto: Record<string, number>;
  sementes: Record<string, number>;
  melhorias: Record<string, number>;
}

interface LoteV1 {
  dono: boolean;
  /** Quadrados diferentes entre si... */
  tipos: QuadradoV1[];
  /** ...e qual deles está em cada uma das 144 posições. */
  mapa: number[];
}

interface QuadradoV1 {
  chao: string;
  tralha?: string;
  planta?: { cultura: string; plantadaEm: number; regadaEm?: number };
}

export const FORMATO_V1: FormatoDeProgresso = {
  versao: 1,
  conversoes: {},

  guardarCabecalho(estado: Estado): CabecalhoV1 {
    const { semente, relogio, moedas, cesto, sementes, melhorias, lotes: _lotes, ...sobrou } = estado;
    // Campo novo no Estado não compila aqui: sem isto, ele seria perdido ao salvar, em silêncio.
    sobrou satisfies Record<string, never>;
    return {
      semente,
      relogio: { ...relogio },
      moedas,
      cesto: { ...cesto },
      sementes: { ...sementes },
      melhorias: { ...melhorias },
    };
  },

  guardarLote(lote: Lote): LoteV1 {
    const tipos: QuadradoV1[] = [];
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
      cesto: abrirQuantidades(c['cesto'], 'cesto'),
      sementes: abrirQuantidades(c['sementes'], 'sementes'),
      melhorias: abrirMelhorias(c['melhorias']),
      lotes,
    };
  },
};

function guardarQuadrado({ chao, tralha, planta }: Quadrado): QuadradoV1 {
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

function abrirQuantidades(salvo: unknown, onde: string): Quantidades {
  const pares = Object.entries(objeto(salvo, onde));
  return Object.fromEntries(pares.map(([id, n]) => [umDe(CULTURAS, id, onde), inteiro(n, onde)]));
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
