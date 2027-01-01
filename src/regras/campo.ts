import {
  LADO_DA_OBRA,
  LADO_DO_LOTE,
  LADO_DO_QUARTO,
  LADO_DO_PREDIO,
  chaveDoLote,
  eEstrada,
  loteDoQuadrado,
  noQuintalDaCasa,
  quadradoDoQuarto,
  type Arvore,
  type Campo,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type Estado,
  type Obra,
  type Setor,
} from '../contratos';
import {
  BONUS_DA_ESTRADA,
  CORES_DOS_SETORES_NOVOS,
  DADOS_DAS_ARVORES,
} from '../dados';
import { ocupados } from './bichos';
import { quadradosDasFabricas } from './industria';

/**
 * SETORES E ESTRADAS. Contas sobre o campo; quem muda é `campo-acoes.ts`.
 */
export const CAMPO_NOVO: Campo = { setores: [], estradas: [], arvores: [], tratores: [], carreta: null, viagemDaCarreta: null };

export const chaveDoQuadrado = ({ x, y }: EnderecoQuadrado): string => `${x},${y}`;

export function abrirQuadradoDaEstrada(texto: string): EnderecoQuadrado {
  const [x, y] = texto.split(',').map(Number) as [number, number];
  return { x, y };
}

export function quartoDe({ x, y }: EnderecoQuadrado): ChaveQuarto {
  const lx = Math.floor(x / LADO_DO_LOTE);
  const ly = Math.floor(y / LADO_DO_LOTE);
  const q = (x - lx * LADO_DO_LOTE < LADO_DO_QUARTO ? 0 : 1) + (y - ly * LADO_DO_LOTE < LADO_DO_QUARTO ? 0 : 2);
  return `${lx},${ly}:${q}`;
}

export const casasDaArvore = ({ x, y }: EnderecoQuadrado): readonly EnderecoQuadrado[] => [
  { x, y },
  { x: x + 1, y },
  { x, y: y + 1 },
  { x: x + 1, y: y + 1 },
];

export const arvoreEm = (arvores: readonly Arvore[], q: EnderecoQuadrado): number =>
  arvores.findIndex((a) => q.x >= a.x && q.x <= a.x + 1 && q.y >= a.y && q.y <= a.y + 1);

type ComObras = Pick<Estado, 'bichos' | 'campo' | 'industria' | 'natureza' | 'sede'>;

/** Onde não se planta: tudo o que está construído, e os pedaços a mais do quintal (o da casa nem é terra do jogador). */
export function foraDoUso(estado: ComObras): ReadonlySet<string> {
  // Pergunta-se isto a cada painel, e a resposta só muda com obra: guarda a última. Bicho que come, fruta colhida e fornada não contam.
  const { bichos, campo, industria, natureza, sede } = estado;
  const de = [posicoesDasObras(natureza?.obras), bichos?.lugares, bichos?.mais, bichos?.colmeias, campo?.estradas, sede, campo?.arvores.map((a) => `${a.x},${a.y}`).join(' '), industria?.fabricas.map((f) => `${f.tipo}${f.x},${f.y}`).join(' ')];
  if (!ultimoFora?.de.every((x, i) => x === de[i])) ultimoFora = { de, casas: contarFora(estado) };
  return ultimoFora!.casas;
}
let ultimoFora: { readonly de: readonly unknown[]; readonly casas: ReadonlySet<string> } | null = null;

/** Só o lugar conta: subir o nível da obra não tira terra de ninguém. */
const posicoes = new WeakMap<readonly Obra[], string>();
function posicoesDasObras(obras: readonly Obra[] | undefined): string {
  if (!obras?.length) return '';
  let texto = posicoes.get(obras);
  if (texto === undefined) posicoes.set(obras, (texto = obras.map((o) => `${o.tipo}${o.x},${o.y}`).join(' ')));
  return texto;
}

function contarFora(estado: ComObras): ReadonlySet<string> {
  const obras = ocupadosPorObra(estado);
  if (!estado.sede?.quintal.length) return obras;
  const casas = new Set(obras);
  for (const quarto of estado.sede.quintal) for (let i = 0; i < LADO_DO_QUARTO ** 2; i++) casas.add(chaveDoQuadrado(quadradoDoQuarto(quarto, i)));
  return casas;
}

/** Onde não se constrói: bichos, caixas, fábricas, obras de água e energia, prédios da casa, estradas e árvores. Nos pedaços a mais do quintal pode. */
export function ocupadosPorObra({ bichos, campo, industria, natureza, sede }: ComObras): ReadonlySet<string> {
  const dosBichos = ocupados(bichos);
  const dasFabricas = quadradosDasFabricas(industria);
  const predios = Object.values(sede?.predios ?? {});
  const obras = natureza?.obras ?? [];
  if (!predios.length && !dasFabricas.length && !obras.length && !campo?.estradas.length && !campo?.arvores.length) return dosBichos;
  const casas = new Set(dosBichos);
  for (const o of obras) for (let i = 0; i < LADO_DA_OBRA[o.tipo] ** 2; i++) casas.add(`${o.x + (i % LADO_DA_OBRA[o.tipo])},${o.y + Math.floor(i / LADO_DA_OBRA[o.tipo])}`);
  for (const c of dasFabricas) casas.add(chaveDoQuadrado(c));
  for (const p of predios) for (let i = 0; i < LADO_DO_PREDIO ** 2; i++) casas.add(`${p.x + (i % LADO_DO_PREDIO)},${p.y + Math.floor(i / LADO_DO_PREDIO)}`);
  for (const e of campo?.estradas ?? []) casas.add(e);
  for (const a of campo?.arvores ?? []) for (const c of casasDaArvore(a)) casas.add(chaveDoQuadrado(c));
  return casas;
}

const VIZINHOS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;

/** A estrada sem fim e o quintal da casa: dali sai a estrada do jogador. */
const eDaSede = (q: EnderecoQuadrado): boolean => eEstrada(q) || noQuintalDaCasa(q);

export interface Ligacao {
  /** Cada quadrado de estrada ligado à sede, com o tanto de passos até lá. */
  readonly passos: ReadonlyMap<string, number>;
  /** Quanto a mais (em %) sai de cada quarto encostado na estrada ligada. */
  readonly bonus: ReadonlyMap<ChaveQuarto, number>;
}

const guardadas = new WeakMap<readonly string[], Ligacao>();
const SEM_LIGACAO: Ligacao = { passos: new Map(), bonus: new Map() };

export function bonusDaDistancia(passos: number): number {
  const { maximo, minimo, perto, longe } = BONUS_DA_ESTRADA;
  const parte = Math.min(1, Math.max(0, (passos - perto) / (longe - perto)));
  return Math.round(maximo - (maximo - minimo) * parte);
}

export function ligacao(estradas: readonly string[] | undefined): Ligacao {
  if (!estradas?.length) return SEM_LIGACAO;
  let achada = guardadas.get(estradas);
  if (achada) return achada;
  const todas = new Set(estradas);
  const passos = new Map<string, number>();
  const fila: EnderecoQuadrado[] = [];
  for (const texto of estradas) {
    const q = abrirQuadradoDaEstrada(texto);
    if (VIZINHOS.some(([dx, dy]) => eDaSede({ x: q.x + dx, y: q.y + dy }))) {
      passos.set(texto, 1);
      fila.push(q);
    }
  }
  const bonus = new Map<ChaveQuarto, number>();
  for (let i = 0; i < fila.length; i++) {
    const q = fila[i]!;
    const n = passos.get(chaveDoQuadrado(q))!;
    for (const [dx, dy] of VIZINHOS) {
      const v = { x: q.x + dx, y: q.y + dy };
      const texto = chaveDoQuadrado(v);
      const quarto = quartoDe(v);
      // A fila sai em ordem de distância: o primeiro que chega é o menor caminho.
      if (!bonus.has(quarto)) bonus.set(quarto, bonusDaDistancia(n));
      if (todas.has(texto) && !passos.has(texto)) {
        passos.set(texto, n + 1);
        fila.push(v);
      }
    }
  }
  achada = { passos, bonus };
  guardadas.set(estradas, achada);
  return achada;
}

const soltas = new WeakMap<readonly string[], readonly string[]>();
/** Os quadrados de rua que não chegam na casa. A mesma lista enquanto as ruas não mudam. */
export function ruasSoltas(estradas: readonly string[] | undefined): readonly string[] {
  if (!estradas?.length) return NENHUMA;
  let lista = soltas.get(estradas);
  if (!lista) {
    const { passos } = ligacao(estradas);
    soltas.set(estradas, (lista = estradas.filter((e) => !passos.has(e))));
  }
  return lista;
}
const NENHUMA: readonly string[] = [];

/** O bônus do setor é a média dos quartos dele. */
export function bonusDoSetor(estradas: readonly string[] | undefined, setor: Setor): number {
  const { bonus } = ligacao(estradas);
  return setor.quartos.length ? Math.round(setor.quartos.reduce((s, q) => s + (bonus.get(q) ?? 0), 0) / setor.quartos.length) : 0;
}

/** A fruta ou a unidade a mais do setor com estrada: sorte que se repete, como a da abelha. */
export const sobraDaEstrada = (bonus: number, semente: number, x: number, y: number): boolean =>
  bonus > 0 && ((((Math.floor(semente / 7) + x * 37 + y * 53) % 100) + 100) % 100) < bonus;

export const frutasDaArvore = (tipo: Arvore['tipo'], bonus: number): number => Math.round(DADOS_DAS_ARVORES[tipo].frutas * (1 + bonus / 100));

export const AREA_DE_CASA: readonly ChaveQuarto[] = ['0,0:0', '0,0:1', '0,0:2', '0,0:3'];

/** O número que um setor novo ganha. */
export const proximoId = (setores: readonly Setor[]): number => setores.reduce((m, s) => Math.max(m, s.id), 0) + 1;
export const corNova = (id: number): number => CORES_DOS_SETORES_NOVOS[(id - 1) % CORES_DOS_SETORES_NOVOS.length]!;

/**
 * O campo nasce quando os pedidos se abrem, sem área nenhuma: quem cria é o jogador. Até 2026-12-28 nascia uma para
 * cada pedaço que um ajudante cuidava, uma por cima da outra, e numa fazenda grande isso só atrapalhava.
 */
export function comCampo(estado: Estado): Estado {
  return estado.campo || !estado.negocio ? estado : { ...estado, campo: CAMPO_NOVO };
}

/** A chave do lote de um quadrado. */
export const loteDe = (q: EnderecoQuadrado) => chaveDoLote(loteDoQuadrado(q));
