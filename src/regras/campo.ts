import {
  LADO_DO_LOTE,
  LADO_DO_QUARTO,
  LADO_DO_PREDIO,
  LOTE_DA_SEDE,
  abrirChave,
  chaveDoLote,
  eEstrada,
  indiceNoLote,
  loteDoQuadrado,
  quadradoDoQuarto,
  type Ajudante,
  type Arvore,
  type Campo,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type Estado,
  type GargaloDoSetor,
  type PainelDoSetor,
  type Setor,
} from '../contratos';
import {
  BONUS_DA_ESTRADA,
  CORES_DOS_SETORES_NOVOS,
  DADOS_DAS_ARVORES,
  DADOS_DAS_CULTURAS,
  QUADRADOS_DO_TRATOR,
  QUADRADOS_POR_TAREFA,
  SEGUNDOS_DA_TAREFA,
} from '../dados';
import { ocupados } from './bichos';
import { quadradosDasFabricas } from './industria';
import { cabeNoPaiol, somar } from './paiol';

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

type ComObras = Pick<Estado, 'bichos' | 'campo' | 'industria' | 'sede'>;

/** Onde não se planta: tudo o que está construído, e o quintal. */
export function foraDoUso(estado: ComObras): ReadonlySet<string> {
  const obras = ocupadosPorObra(estado);
  if (!estado.sede?.quintal.length) return obras;
  const casas = new Set(obras);
  for (const quarto of estado.sede.quintal) for (let i = 0; i < LADO_DO_QUARTO ** 2; i++) casas.add(chaveDoQuadrado(quadradoDoQuarto(quarto, i)));
  return casas;
}

/** Onde não se constrói: bichos, caixas, fábricas, prédios da casa, estradas e árvores. No quintal pode. */
export function ocupadosPorObra({ bichos, campo, industria, sede }: ComObras): ReadonlySet<string> {
  const dosBichos = ocupados(bichos);
  const dasFabricas = quadradosDasFabricas(industria);
  const predios = Object.values(sede?.predios ?? {});
  if (!predios.length && !dasFabricas.length && !campo?.estradas.length && !campo?.arvores.length) return dosBichos;
  const casas = new Set(dosBichos);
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

/** A estrada sem fim e o chão da sede: dali sai a estrada do jogador. */
const eDaSede = (q: EnderecoQuadrado): boolean => {
  const lote = loteDoQuadrado(q);
  return eEstrada(q) || (lote.x === LOTE_DA_SEDE.x && lote.y === LOTE_DA_SEDE.y);
};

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
const DA_TERRA: readonly Ajudante['funcao'][] = ['limpar', 'plantar', 'colher'];

/** O número que um setor novo ganha. */
export const proximoId = (setores: readonly Setor[]): number => setores.reduce((m, s) => Math.max(m, s.id), 0) + 1;
export const corNova = (id: number): number => CORES_DOS_SETORES_NOVOS[(id - 1) % CORES_DOS_SETORES_NOVOS.length]!;

/**
 * O campo nasce quando os pedidos se abrem. As áreas de hoje viram setores, um para cada área
 * diferente, e cada ajudante continua fazendo exatamente o que fazia.
 */
export function comCampo(estado: Estado): Estado {
  if (estado.campo || !estado.negocio) return estado;
  const setores: Setor[] = [];
  const porArea = new Map<string, number>();
  const gente = estado.gente;
  const ajudantes = gente?.ajudantes.map((a) => {
    if (!DA_TERRA.includes(a.funcao)) return a;
    const quartos = a.area.length ? a.area : AREA_DE_CASA;
    const chave = [...quartos].sort().join(' ');
    let posicao = porArea.get(chave);
    if (posicao === undefined) {
      const id = proximoId(setores);
      posicao = setores.push({ id, tipo: 'horta', nome: '', cor: corNova(id), quartos, cultura: a.cultura }) - 1;
      porArea.set(chave, posicao);
    }
    if (a.funcao === 'plantar') setores[posicao] = { ...setores[posicao]!, cultura: a.cultura };
    return { ...a, setor: setores[posicao]!.id };
  });
  return { ...estado, campo: { ...CAMPO_NOVO, setores }, ...(gente && { gente: { ...gente, ajudantes: ajudantes! } }) };
}

export const casasDoTrator = QUADRADOS_DO_TRATOR;

/** O que o setor rende por minuto, mais ou menos, e o que mais o segura. */
export function painelDoSetor(estado: Estado, id: number, agora: number, prontaEm: (cultura: keyof typeof DADOS_DAS_CULTURAS, plantadaEm: number, regadaEm: number | null) => number): PainelDoSetor | null {
  const setor = estado.campo?.setores.find((s) => s.id === id);
  if (!setor) return null;
  const gente = (estado.gente?.ajudantes ?? []).filter((a) => a.setor === id);
  const porFuncao: PainelDoSetor['porFuncao'] = {};
  for (const a of gente) if (a.funcao) porFuncao[a.funcao] = (porFuncao[a.funcao] ?? 0) + 1;
  const bonus = bonusDoSetor(estado.campo!.estradas, setor);
  const porTarefa = 60 / SEGUNDOS_DA_TAREFA;
  const capacidade = (funcao: Ajudante['funcao']) =>
    gente.filter((a) => a.funcao === funcao || a.funcao === 'trator').reduce((s, a) => s + (a.funcao === 'trator' ? casasDoTrator : QUADRADOS_POR_TAREFA + a.nivel) * porTarefa, 0);

  let casas = 0;
  let prontas = 0;
  let vazias = 0;
  let plantadas = 0;
  let ganho = 0;
  let tempo = 0;
  const fora = foraDoUso(estado);
  for (const quarto of setor.quartos) {
    const { x, y } = abrirChave(quarto);
    const lote = estado.lotes[`${x},${y}`];
    if (!lote) continue;
    for (let i = 0; i < LADO_DO_QUARTO * LADO_DO_QUARTO; i++) {
      const onde = quadradoDoQuarto(quarto, i);
      if (fora.has(chaveDoQuadrado(onde))) continue;
      const q = lote.quadrados[indiceNoLote(onde)]!;
      casas++;
      if (q.planta) {
        plantadas++;
        if (prontaEm(q.planta.cultura, q.planta.plantadaEm, q.planta.regadaEm) <= agora) prontas++;
      } else if (q.chao === 'preparado') vazias++;
    }
  }
  const arvores = estado.campo!.arvores.filter((a) => setor.quartos.includes(quartoDe(a)));
  let porMinuto = 0;
  if (setor.tipo === 'pomar') {
    if (capacidade('colher') > 0) for (const a of arvores) porMinuto += (DADOS_DAS_ARVORES[a.tipo].frutas * (1 + bonus / 100) * DADOS_DAS_ARVORES[a.tipo].venda) / (DADOS_DAS_ARVORES[a.tipo].cada / 60);
  } else if (setor.tipo === 'horta') {
    const c = DADOS_DAS_CULTURAS[setor.cultura];
    ganho = c.venda * (1 + bonus / 100) - c.semente;
    tempo = c.segundos / 60;
    porMinuto = Math.min(casas / tempo, capacidade('colher'), capacidade('plantar')) * ganho;
  }

  const negocio = estado.negocio;
  const muito = Math.max(6, casas * 0.25);
  let gargalo: GargaloDoSetor = 'andando';
  if (setor.tipo === 'pomar' && !arvores.length) gargalo = 'semArvores';
  else if (setor.tipo !== 'pasto' && !gente.some((a) => a.funcao)) gargalo = 'semAjudantes';
  else if (negocio && somar(negocio.paiol) >= cabeNoPaiol(negocio) - 2) gargalo = 'paiolCheio';
  else if (setor.tipo === 'horta' && (prontas > muito || (prontas > 0 && !capacidade('colher')))) gargalo = 'maosParaColher';
  else if (setor.tipo === 'horta' && (vazias > muito || (vazias > 0 && !capacidade('plantar'))))
    gargalo = estado.moedas < DADOS_DAS_CULTURAS[setor.cultura].semente + 1 ? 'semDinheiro' : 'maosParaPlantar';
  else if (gente.some((a) => a.aduba && a.funcao === 'plantar') && (estado.bichos?.adubo ?? 0) === 0) gargalo = 'faltaAdubo';
  else if (setor.tipo !== 'pasto' && !bonus) gargalo = 'semEstrada';

  return { setor, porMinuto: Math.round(porMinuto), gargalo, porFuncao, ajudantes: gente.length, bonus, casas, plantadas, prontas, vazias, arvores: arvores.length };
}

/** A chave do lote de um quadrado. */
export const loteDe = (q: EnderecoQuadrado) => chaveDoLote(loteDoQuadrado(q));
