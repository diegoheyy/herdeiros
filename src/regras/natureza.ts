import {
  LADO_DA_FABRICA,
  LADO_DA_OBRA,
  LADO_DO_LOTE,
  LADO_DO_QUARTO,
  OBRAS,
  OBRAS_DA_AGUA,
  OBRAS_DA_ENERGIA,
  lotesDoJogador,
  TODAS_AS_CULTURAS,
  abrirChave,
  casasDaObra,
  comoTempoDeJogo,
  eEstrada,
  indiceNoLote,
  quadradoDoQuarto,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type Estado,
  type Estoque,
  type IdCultura,
  type IdMapa,
  type IdObra,
  type ManchaDoMapa,
  type MapaColorido,
  type Natureza,
  type Obra,
  type PreviaDaObra,
  type Setor,
  type SituacaoDaNatureza,
  type SituacaoDaObra,
  type SituacaoDoEstoque,
  type Solo,
} from '../contratos';
import {
  AGUA_PARA_TODOS,
  ALCANCE_DO_IRRIGADOR,
  ALCANCE_DO_POCO,
  ALCANCE_DO_VENTO,
  ALCANCE_POR_NIVEL,
  DADOS_DAS_CULTURAS,
  CULTURAS_PARA_A_ROTACAO,
  ENERGIA_DA_FORNADA,
  FABRICAS_PARA_A_ENERGIA,
  GUARDA_DA_OBRA,
  HORTAS_PARA_A_ROTACAO,
  LOTES_PARA_A_AGUA,
  MENOS_QUE_ISTO_NAO_CAI,
  PARTE_DO_NIVEL_DA_OBRA,
  PERDA_POR_VIZINHO,
  POCOS_PARA_A_ENERGIA,
  POTENCIA_DA_OBRA,
  POTENCIA_DO_NIVEL_DA_OBRA,
  PRECO_DA_OBRA,
  PRESSA_DA_IRRIGACAO,
  PRODUCAO_DA_OBRA,
  PRODUCAO_POR_NIVEL,
  SEGUNDOS_DA_FORNADA,
  SEGUNDOS_DE_QUEM_DEMORA,
  SEM_BATERIA,
  SEM_CAIXA,
  SOLO,
} from '../dados';
import { foraDoUso, ocupadosPorObra } from './campo';
import { culturasLiberadas } from './niveis';
import { eDoJogador } from './precos';

/** ÁGUA, ENERGIA E SOLO. Contas; quem muda por ordem do jogador é `natureza-acoes.ts`. */

const SEM_OBRAS: readonly Obra[] = [];
export const naturezaNova = (t: number): Natureza => ({ obras: SEM_OBRAS, agua: { quanto: 0, em: comoTempoDeJogo(t) }, energia: { quanto: 0, em: comoTempoDeJogo(t) }, solo: {} });

// ---------------------------------------------------------------- preços e o que cada obra faz
const dezenas = (n: number) => Math.round(n / 10) * 10;
export const precoDaObra = (tipo: IdObra, quantas: number): number => dezenas(PRECO_DA_OBRA[tipo] * (quantas + 1) ** POTENCIA_DA_OBRA);
export const precoDoNivelDaObra = ({ tipo, nivel }: Pick<Obra, 'tipo' | 'nivel'>): number =>
  dezenas(PRECO_DA_OBRA[tipo] * PARTE_DO_NIVEL_DA_OBRA * (nivel + 1) ** POTENCIA_DO_NIVEL_DA_OBRA[tipo]);
export const quantasHa = (obras: readonly Obra[], tipo: IdObra): number => obras.reduce((n, o) => n + (o.tipo === tipo ? 1 : 0), 0);

export const alcanceDoIrrigador = (nivel: number): number => ALCANCE_DO_IRRIGADOR + ALCANCE_POR_NIVEL * nivel;
/** Por minuto, guardado a mais ou, no irrigador, o alcance. `aproveita` só pesa no que depende do lugar. */
export function fazDaObra(tipo: IdObra, nivel: number, aproveita = 1): number {
  if (tipo === 'irrigador') return alcanceDoIrrigador(nivel);
  if (tipo === 'caixa' || tipo === 'bateria') return GUARDA_DA_OBRA[tipo] * (nivel + 1);
  return Math.round(PRODUCAO_DA_OBRA[tipo] * (1 + PRODUCAO_POR_NIVEL * nivel) * aproveita * 100) / 100;
}

// ---------------------------------------------------------------- uma novidade por vez
/** Se esta obra já aparece para comprar. Quem já tem muda, melhora e vende sempre. */
export function obraLiberada(estado: Estado, tipo: IdObra): boolean {
  if ((OBRAS_DA_AGUA as readonly IdObra[]).includes(tipo)) return lotesDoJogador(estado).length >= LOTES_PARA_A_AGUA;
  return (estado.industria?.fabricas.length ?? 0) >= FABRICAS_PARA_A_ENERGIA && quantasHa(estado.natureza?.obras ?? SEM_OBRAS, 'poco') >= POCOS_PARA_A_ENERGIA;
}

export const rotacaoLiberada = (estado: Estado): boolean =>
  (estado.campo?.setores.filter((s) => s.tipo === 'horta').length ?? 0) >= HORTAS_PARA_A_ROTACAO && culturasLiberadas(estado).length >= CULTURAS_PARA_A_ROTACAO;

/** Quem já tem a obra ou a rotação continua vendo o mapa dela. */
function mapasQueServem(estado: Estado): readonly Mapa[] {
  const tem = (tipos: readonly IdObra[]) => tipos.some((t) => quantasHa(estado.natureza?.obras ?? SEM_OBRAS, t) > 0);
  return [
    ...(obraLiberada(estado, 'poco') || tem(OBRAS_DA_AGUA) ? (['agua'] as const) : []),
    ...(obraLiberada(estado, 'placa') || tem(OBRAS_DA_ENERGIA) ? (['energia'] as const) : []),
    ...(rotacaoLiberada(estado) || estado.campo?.setores.some((s) => s.rotacao) ? (['solo'] as const) : []),
  ];
}

// ---------------------------------------------------------------- sol, vento e água do chão
/** O que faz sombra, tira vento ou divide a água: árvores, fábricas e obras. */
interface Caixa {
  readonly x: number;
  readonly y: number;
  readonly lado: number;
  /** Só nas obras: a própria não se atrapalha. */
  readonly id?: number;
  readonly tipo?: IdObra;
}
const coisasEmVolta = (estado: Estado): readonly Caixa[] => [
  ...(estado.campo?.arvores ?? []).map((a) => ({ x: a.x, y: a.y, lado: 2 })),
  ...(estado.industria?.fabricas ?? []).map((f) => ({ x: f.x, y: f.y, lado: LADO_DA_FABRICA })),
  ...(estado.natureza?.obras ?? SEM_OBRAS).map((o) => ({ x: o.x, y: o.y, lado: LADO_DA_OBRA[o.tipo], id: o.id, tipo: o.tipo })),
];
/** Quantos quadrados separam as duas: 0 é encostado (até de canto) e negativo é em cima. */
const vao = (a: Caixa, b: Caixa): number => Math.max(a.x - (b.x + b.lado), b.x - (a.x + a.lado), a.y - (b.y + b.lado), b.y - (a.y + a.lado));

/** De 0 a 1. `menos` é o id da própria obra. `coisas` pronto poupa montar a lista a cada obra. */
export function aproveitaEm(estado: Estado, tipo: IdObra, canto: EnderecoQuadrado, menos?: number, coisas = coisasEmVolta(estado)): number {
  if (tipo !== 'placa' && tipo !== 'catavento' && tipo !== 'poco') return 1;
  const eu: Caixa = { x: canto.x, y: canto.y, lado: LADO_DA_OBRA[tipo] };
  const alcance = tipo === 'placa' ? 0 : tipo === 'poco' ? ALCANCE_DO_POCO : ALCANCE_DO_VENTO;
  let vizinhos = 0;
  for (const c of coisas) {
    // A placa pega sombra de tudo; o vento só disputa com cata-vento, árvore e fábrica; a água do chão, só com outro poço.
    if (c.id !== undefined && (c.id === menos || (tipo !== 'placa' && c.tipo !== tipo))) continue;
    if (c.id === undefined && tipo === 'poco') continue;
    const d = vao(eu, c);
    if (d >= 0 && d <= alcance) vizinhos++;
  }
  return Math.max(MENOS_QUE_ISTO_NAO_CAI, 1 - PERDA_POR_VIZINHO * vizinhos);
}

// ---------------------------------------------------------------- produção e o que cabe
export interface Ritmo {
  readonly agua: number;
  readonly energia: number;
  readonly cabeAgua: number;
  readonly cabeEnergia: number;
}
const RITMO_PARADO: Ritmo = { agua: 0, energia: 0, cabeAgua: SEM_CAIXA, cabeEnergia: SEM_BATERIA };
const ritmos = new WeakMap<readonly Obra[], { readonly arvores: unknown; readonly fabricas: unknown; readonly ritmo: Ritmo }>();

export function ritmo(estado: Estado): Ritmo {
  const obras = estado.natureza?.obras;
  if (!obras?.length) return RITMO_PARADO;
  const arvores = estado.campo?.arvores;
  const fabricas = estado.industria?.fabricas;
  const antes = ritmos.get(obras);
  if (antes && antes.arvores === arvores && antes.fabricas === fabricas) return antes.ritmo;
  let agua = 0;
  let energia = 0;
  let cabeAgua = SEM_CAIXA;
  let cabeEnergia = SEM_BATERIA;
  const coisas = coisasEmVolta(estado);
  for (const o of obras) {
    if (o.tipo === 'caixa') cabeAgua += fazDaObra(o.tipo, o.nivel);
    else if (o.tipo === 'bateria') cabeEnergia += fazDaObra(o.tipo, o.nivel);
    else if (o.tipo === 'poco') agua += fazDaObra(o.tipo, o.nivel, aproveitaEm(estado, o.tipo, o, o.id, coisas));
    else if (o.tipo === 'placa' || o.tipo === 'catavento') energia += fazDaObra(o.tipo, o.nivel, aproveitaEm(estado, o.tipo, o, o.id, coisas));
  }
  const novo = { agua, energia, cabeAgua, cabeEnergia };
  ritmos.set(obras, { arvores, fabricas, ritmo: novo });
  return novo;
}

/** Milissegundos por unidade, inteiro: assim a conta não acumula sobra de vírgula. */
const msPorUnidade = (porMinuto: number): number => (porMinuto > 0 ? Math.max(1, Math.round(60_000 / porMinuto)) : Infinity);

/**
 * O estoque na hora `t`. Avança `em` só pelo tempo que virou unidade inteira, e cheio não acumula tempo:
 * acertar em duas vezes dá o mesmo que de uma.
 */
export function acertar(e: Estoque, porMinuto: number, cabe: number, t: number): Estoque {
  const dura = msPorUnidade(porMinuto);
  const n = Number.isFinite(dura) ? Math.max(0, Math.floor((t - e.em) / dura)) : 0;
  const quanto = e.quanto + n;
  if (quanto >= cabe || !Number.isFinite(dura)) return { quanto: Math.min(cabe, quanto), em: comoTempoDeJogo(Math.max(e.em, t)) };
  return n ? { quanto, em: comoTempoDeJogo(e.em + n * dura) } : e;
}

export function acertada(estado: Estado, natureza: Natureza, t: number): Natureza {
  const r = ritmo({ ...estado, natureza });
  return { ...natureza, agua: acertar(natureza.agua, r.agua, r.cabeAgua, t), energia: acertar(natureza.energia, r.energia, r.cabeEnergia, t) };
}

// ---------------------------------------------------------------- irrigação
const molhados = new WeakMap<readonly Obra[], Map<string, Uint8Array | null>>();

/** Os quadrados do lote que algum irrigador alcança (1) ou não (0); `null` se nenhum. */
export function molhadoDoLote(obras: readonly Obra[] | undefined, x: number, y: number): Uint8Array | null {
  if (!obras?.length) return null;
  let lotes = molhados.get(obras);
  if (!lotes) molhados.set(obras, (lotes = new Map()));
  const chave = `${x},${y}`;
  let mapa = lotes.get(chave);
  if (mapa !== undefined) return mapa;
  mapa = null;
  const x0 = x * LADO_DO_LOTE;
  const y0 = y * LADO_DO_LOTE;
  for (const o of obras) {
    if (o.tipo !== 'irrigador') continue;
    const r = alcanceDoIrrigador(o.nivel);
    const de = Math.max(o.y - r - y0, 0);
    const ate = Math.min(o.y + r - y0, LADO_DO_LOTE - 1);
    const esquerda = Math.max(o.x - r - x0, 0);
    const direita = Math.min(o.x + r - x0, LADO_DO_LOTE - 1);
    if (de > ate || esquerda > direita) continue;
    mapa ??= new Uint8Array(LADO_DO_LOTE * LADO_DO_LOTE);
    for (let linha = de; linha <= ate; linha++) mapa.fill(1, linha * LADO_DO_LOTE + esquerda, linha * LADO_DO_LOTE + direita + 1);
  }
  lotes.set(chave, mapa);
  return mapa;
}

export function alcancado(obras: readonly Obra[] | undefined, q: EnderecoQuadrado): boolean {
  const x = Math.floor(q.x / LADO_DO_LOTE);
  const y = Math.floor(q.y / LADO_DO_LOTE);
  return molhadoDoLote(obras, x, y)?.[indiceNoLote(q)] === 1;
}

// ---------------------------------------------------------------- solo
export interface SoloVivo {
  forca: number;
  ultima: IdCultura;
  vezes: number;
}

/** Uma colheita neste quarto. Muda `s` no lugar. */
export function anotarColheita(s: SoloVivo, cultura: IdCultura): void {
  if (cultura === s.ultima) {
    s.vezes++;
    if (s.vezes % SOLO.cansa === 0) s.forca = Math.max(0, s.forca - SOLO.perda);
    if (s.vezes >= 2 * SOLO.cansa) s.vezes -= SOLO.cansa;
    return;
  }
  if (s.vezes >= SOLO.troca) {
    s.forca = Math.min(SOLO.teto, s.forca + SOLO.ganho * (cultura === 'feijao' ? 2 : 1));
    s.ultima = cultura;
    s.vezes = 1;
    return;
  }
  // Colheita de outra no meio desconta: misturar quadrado a quadrado não rende de graça.
  if (--s.vezes <= 0) {
    s.ultima = cultura;
    s.vezes = 1;
  }
}

/** A unidade a mais do solo: a mesma sorte que se repete da estrada, em outro passo para não cair junto. */
export const sobraDoSolo = (forca: number, plantadaEm: number, x: number, y: number): boolean =>
  forca > 0 && ((((Math.floor(plantadaEm / 11) + x * 41 + y * 17 + 31) % 100) + 100) % 100) < forca;

/** A lista que vale: horta, de 2 em diante, e toda liberada; senão, `null`. */
export function rotacaoDe(setor: Setor | undefined, liberadas: readonly IdCultura[]): readonly IdCultura[] | null {
  const r = setor?.tipo === 'horta' ? setor.rotacao : undefined;
  return r && r.length >= 2 && r.every((c) => TODAS_AS_CULTURAS.includes(c) && liberadas.includes(c)) ? r : null;
}

/** A seguinte à última do quarto, ou a primeira. */
export const proximaDaRotacao = (lista: readonly IdCultura[], ultima: IdCultura | undefined): IdCultura => lista[(lista.indexOf(ultima!) + 1) % lista.length]!;

/**
 * O que a conta dos ajudantes e o gesto da mão mexem na natureza, sem criar objeto por quadrado.
 * `pronto` devolve a natureza nova, ou a de antes se nada se gastou nem colheu.
 */
export class Caderno {
  private contado: Ritmo | null = null;
  private agua: { quanto: number; em: number };
  private energia: { quanto: number; em: number };
  private readonly solo = new Map<ChaveQuarto, SoloVivo>();
  private readonly mexidos = new Set<ChaveQuarto>();
  private mudouEstoque = false;
  private readonly base: Natureza | undefined;

  constructor(private readonly estado: Estado) {
    this.base = estado.natureza;
    this.agua = { ...(this.base?.agua ?? { quanto: 0, em: 0 }) };
    this.energia = { ...(this.base?.energia ?? { quanto: 0, em: 0 }) };
  }

  get obras(): readonly Obra[] | undefined {
    return this.base?.obras;
  }

  /** `minimo`: só gasta se o estoque tiver pelo menos esta parte do que cabe. */
  private gastar(qual: 'agua' | 'energia', n: number, t: number, minimo = 0): boolean {
    if (!this.base?.obras.length) return false;
    const e = this[qual];
    const r = (this.contado ??= ritmo(this.estado));
    const dura = msPorUnidade(r[qual]);
    const cabe = qual === 'agua' ? r.cabeAgua : r.cabeEnergia;
    const juntou = Number.isFinite(dura) ? Math.max(0, Math.floor((t - e.em) / dura)) : 0;
    let quanto = e.quanto + juntou;
    let em = e.em + (juntou ? juntou * dura : 0);
    if (quanto >= cabe || !Number.isFinite(dura)) [quanto, em] = [Math.min(cabe, quanto), Math.max(e.em, t)];
    // Sem o bastante, não se toca em nada: a conta fica igual para quem olhou e para quem não olhou.
    if (quanto < n || quanto < cabe * minimo) return false;
    e.quanto = quanto - n;
    e.em = em;
    this.mudouEstoque = true;
    return true;
  }

  /** Com pouca água, só bebe quem demora: é onde ela rende. */
  molhar(t: number, cultura: IdCultura): boolean {
    return this.gastar('agua', 1, t, DADOS_DAS_CULTURAS[cultura].segundos < SEGUNDOS_DE_QUEM_DEMORA ? AGUA_PARA_TODOS : 0);
  }

  ligar(t: number): boolean {
    return this.gastar('energia', ENERGIA_DA_FORNADA, t);
  }

  private soloDe(quarto: ChaveQuarto): SoloVivo | undefined {
    let s = this.solo.get(quarto);
    if (!s) {
      const salvo = this.base?.solo[quarto];
      if (salvo) this.solo.set(quarto, (s = { ...salvo }));
    }
    return s;
  }

  ultima(quarto: ChaveQuarto): IdCultura | undefined {
    return this.soloDe(quarto)?.ultima;
  }

  /** Devolve a força que valia para esta colheita e a anota. */
  colher(quarto: ChaveQuarto, cultura: IdCultura): number {
    this.mexidos.add(quarto);
    const s = this.soloDe(quarto);
    if (!s) {
      this.solo.set(quarto, { forca: 0, ultima: cultura, vezes: 1 });
      return 0;
    }
    const forca = s.forca;
    anotarColheita(s, cultura);
    return forca;
  }

  forca(quarto: ChaveQuarto): number {
    return this.soloDe(quarto)?.forca ?? 0;
  }

  pronto(): Natureza | undefined {
    if (!this.mudouEstoque && !this.mexidos.size) return this.base;
    // Sem obra, a hora do estoque não vale nada: zero, para não depender de quando a conta parou.
    const base = this.base ?? naturezaNova(0);
    let { solo } = base;
    if (this.mexidos.size) {
      const novo = { ...solo } as Record<ChaveQuarto, Solo>;
      for (const q of this.mexidos) novo[q] = { ...this.solo.get(q)! };
      solo = novo;
    }
    return {
      ...base,
      solo,
      ...(this.mudouEstoque && {
        agua: { quanto: this.agua.quanto, em: comoTempoDeJogo(this.agua.em) },
        energia: { quanto: this.energia.quanto, em: comoTempoDeJogo(this.energia.em) },
      }),
    };
  }
}

// ---------------------------------------------------------------- lugar
/** Terra do jogador, sem estrada, bicho, árvore, fábrica, prédio nem outra obra. Planta pode: ela sai, com a semente de volta. */
export function podeObra(estado: Estado, tipo: IdObra, canto: EnderecoQuadrado, qual?: number): boolean {
  const { natureza } = estado;
  const fora = ocupadosPorObra(qual === undefined || !natureza ? estado : { ...estado, natureza: { ...natureza, obras: natureza.obras.filter((o) => o.id !== qual) } });
  return casasDaObra({ tipo, x: canto.x, y: canto.y }).every((q) => eDoJogador(estado, q) && !eEstrada(q) && !fora.has(`${q.x},${q.y}`));
}

export function previaDaObra(estado: Estado, tipo: IdObra, canto: EnderecoQuadrado, qual?: number): PreviaDaObra {
  const atual = qual === undefined ? undefined : estado.natureza?.obras.find((o) => o.id === qual);
  const nivel = atual?.nivel ?? 0;
  const aproveita = aproveitaEm(estado, tipo, canto, qual);
  const alcanca: EnderecoQuadrado[] = [];
  let repetidos = 0;
  if (tipo === 'irrigador') {
    const outros = (estado.natureza?.obras ?? SEM_OBRAS).filter((o) => o.id !== qual);
    const r = alcanceDoIrrigador(nivel);
    for (let y = canto.y - r; y <= canto.y + r; y++) {
      for (let x = canto.x - r; x <= canto.x + r; x++) {
        const q = { x, y };
        if (!eDoJogador(estado, q)) continue;
        alcanca.push(q);
        if (alcancado(outros, q)) repetidos++;
      }
    }
  }
  return { pode: podeObra(estado, tipo, canto, qual), aproveita, faz: fazDaObra(tipo, nivel, aproveita), alcanca, repetidos };
}

// ---------------------------------------------------------------- o que a tela pergunta
const quartosDeHorta = (estado: Estado): readonly { quarto: ChaveQuarto; setor: Setor }[] => {
  const vistos = new Set<ChaveQuarto>();
  return (estado.campo?.setores ?? []).filter((s) => s.tipo === 'horta').flatMap((setor) =>
    setor.quartos.filter((q) => !vistos.has(q) && vistos.add(q)).map((quarto) => ({ quarto, setor })),
  );
};

/** De um quarto, quanto da terra livre um irrigador alcança (0 a 1). */
function irrigadoDoQuarto(estado: Estado, quarto: ChaveQuarto, fora: ReadonlySet<string>): number {
  const { x, y } = abrirChave(quarto);
  const mapa = molhadoDoLote(estado.natureza?.obras, x, y);
  let livres = 0;
  let tem = 0;
  for (let i = 0; i < LADO_DO_QUARTO ** 2; i++) {
    const q = quadradoDoQuarto(quarto, i);
    if (fora.has(`${q.x},${q.y}`)) continue;
    livres++;
    if (mapa?.[indiceNoLote(q)]) tem++;
  }
  return livres ? tem / livres : 1;
}

/** A água gasta só muda com área, obra ou chão ocupado, e a tela pergunta toda hora: guarda a última conta. */
let ultimaAgua: { readonly de: readonly unknown[]; readonly quanto: number } | null = null;
function gastoDeAgua(estado: Estado): number {
  const fora = foraDoUso(estado);
  const de = [estado.campo?.setores, estado.natureza?.obras, fora];
  if (ultimaAgua?.de.every((x, i) => x === de[i])) return ultimaAgua.quanto;
  let agua = 0;
  for (const { quarto, setor } of quartosDeHorta(estado)) {
    const cultura = DADOS_DAS_CULTURAS[setor.cultura];
    agua += (irrigadoDoQuarto(estado, quarto, fora) * LADO_DO_QUARTO ** 2 * 60) / (cultura.segundos * (1 - PRESSA_DA_IRRIGACAO) + 20);
  }
  ultimaAgua = { de, quanto: Math.round(agua) };
  return ultimaAgua.quanto;
}

/** Menos de metade na última vez que se gastou. A conta do gasto exagera, porque nem toda terra está sempre plantada: quem diz se falta é o estoque. */
const faltaAgua = (estado: Estado): boolean => (estado.natureza?.agua.quanto ?? 0) < ritmo(estado).cabeAgua * AGUA_PARA_TODOS;

const regados = new WeakMap<Setor, { readonly obras: unknown; readonly fora: unknown; readonly parte: number }>();
/** Que parte do que se planta na área nasce irrigada, mais ou menos: o que os irrigadores alcançam, até onde a água dá. */
export function parteIrrigada(estado: Estado, setor: Setor, fora: ReadonlySet<string>): number {
  const obras = estado.natureza?.obras;
  if (!obras?.length || !setor.quartos.length) return 0;
  const antes = regados.get(setor);
  let parte = antes?.parte ?? 0;
  if (antes?.obras !== obras || antes.fora !== fora) {
    parte = setor.quartos.reduce((s, q) => s + irrigadoDoQuarto(estado, q, fora), 0) / setor.quartos.length;
    regados.set(setor, { obras, fora, parte });
  }
  return parte && parte * (faltaAgua(estado) ? Math.min(1, ritmo(estado).agua / Math.max(1, gastoDeAgua(estado))) : 1);
}

/** A média da força do solo da área, em %. */
export const forcaDaArea = (estado: Estado, { quartos }: Setor): number =>
  quartos.length ? quartos.reduce((s, q) => s + (estado.natureza?.solo[q]?.forca ?? 0), 0) / quartos.length : 0;

/** Água e energia por minuto que a fazenda gastaria agora, mais ou menos. */
function gastos(estado: Estado): { agua: number; energia: number } {
  const ligadas = (estado.industria?.fabricas ?? []).filter((f) => f.reserva !== null).length;
  return { agua: gastoDeAgua(estado), energia: Math.round((ligadas * ENERGIA_DA_FORNADA * 60) / SEGUNDOS_DA_FORNADA) };
}

function situacaoDoEstoque(e: Estoque, porMinuto: number, cabe: number, t: number, gastaPorMinuto: number): SituacaoDoEstoque {
  return { tem: acertar(e, porMinuto, cabe, t).quanto, cabe, porMinuto, gastaPorMinuto };
}

export function situacaoDaNatureza(estado: Estado, agora: number): SituacaoDaNatureza | null {
  if (!estado.negocio) return null;
  const natureza = estado.natureza ?? naturezaNova(agora);
  const r = ritmo(estado);
  const g = gastos(estado);
  const coisas = coisasEmVolta(estado);
  return {
    agua: situacaoDoEstoque(natureza.agua, r.agua, r.cabeAgua, agora, g.agua),
    energia: situacaoDoEstoque(natureza.energia, r.energia, r.cabeEnergia, agora, g.energia),
    obras: natureza.obras.map((obra): SituacaoDaObra => {
      const aproveita = aproveitaEm(estado, obra.tipo, obra, obra.id, coisas);
      return { obra, precoDoNivel: precoDoNivelDaObra(obra), faz: fazDaObra(obra.tipo, obra.nivel, aproveita), fazDepois: fazDaObra(obra.tipo, obra.nivel + 1, aproveita), aproveita };
    }),
    ofertas: OBRAS.filter((tipo) => obraLiberada(estado, tipo)).map((tipo) => ({ tipo, preco: precoDaObra(tipo, quantasHa(natureza.obras, tipo)), faz: fazDaObra(tipo, 0) })),
    mapas: mapasQueServem(estado),
    tetoDoSolo: SOLO.teto,
  };
}

/** Onde pôr um irrigador neste quarto: o quadrado livre que mais alcança o que ainda está seco. */
function melhorCantoNoQuarto(estado: Estado, quarto: ChaveQuarto, fora: ReadonlySet<string>): EnderecoQuadrado | null {
  const obras = estado.natureza?.obras;
  const r = alcanceDoIrrigador(0);
  let melhor: EnderecoQuadrado | null = null;
  let mais = 0;
  for (let i = 0; i < LADO_DO_QUARTO ** 2; i++) {
    const c = quadradoDoQuarto(quarto, i);
    if (fora.has(`${c.x},${c.y}`) || !eDoJogador(estado, c)) continue;
    let secos = 0;
    for (let y = c.y - r; y <= c.y + r; y++) for (let x = c.x - r; x <= c.x + r; x++) if (!alcancado(obras, { x, y }) && eDoJogador(estado, { x, y })) secos++;
    if (secos > mais) [melhor, mais] = [c, secos];
  }
  return melhor;
}

type Mapa = Exclude<IdMapa, 'setores'>;

function mapaDaAgua(estado: Estado): MapaColorido {
  const fora = foraDoUso(estado);
  const quartos = quartosDeHorta(estado).map(({ quarto }) => ({ quarto, canto: quadradoDoQuarto(quarto, 0), valor: irrigadoDoQuarto(estado, quarto, fora) }));
  const manchas: ManchaDoMapa[] = quartos.map(({ canto, valor }) => ({ canto, lado: LADO_DO_QUARTO, valor }));
  if (!quartos.length) return { manchas, pior: null };
  const pior = quartos.reduce((m, q) => (q.valor < m.valor ? q : m));
  const r = ritmo(estado);
  // Conselho só do que se pode comprar agora.
  const liberada = obraLiberada(estado, 'poco');
  if (!r.agua) return { manchas, pior: liberada ? { onde: pior.canto, conselho: { tipo: 'porObra', obra: 'poco', canto: null } } : null };
  const coisas = coisasEmVolta(estado);
  let apertado: Obra | null = null;
  let menos = 1;
  for (const o of estado.natureza!.obras) {
    if (o.tipo !== 'poco') continue;
    const a = aproveitaEm(estado, o.tipo, o, o.id, coisas);
    if (a < menos) [apertado, menos] = [o, a];
  }
  if (apertado) return { manchas, pior: { onde: { x: apertado.x, y: apertado.y }, conselho: { tipo: 'mudarObra', obra: apertado.id } } };
  if (!liberada) return { manchas, pior: null };
  if (pior.valor < 0.99) return { manchas, pior: { onde: pior.canto, conselho: { tipo: 'porObra', obra: 'irrigador', canto: melhorCantoNoQuarto(estado, pior.quarto, fora) } } };
  if (faltaAgua(estado) && gastos(estado).agua > r.agua) return { manchas, pior: { onde: pior.canto, conselho: { tipo: 'porObra', obra: 'poco', canto: null } } };
  return { manchas, pior: null };
}

function mapaDaEnergia(estado: Estado): MapaColorido {
  const r = ritmo(estado);
  const gasta = gastos(estado).energia;
  const obras = (estado.natureza?.obras ?? SEM_OBRAS).filter((o) => o.tipo === 'placa' || o.tipo === 'catavento');
  const coisas = coisasEmVolta(estado);
  const manchas: ManchaDoMapa[] = obras.map((o) => ({ canto: { x: o.x, y: o.y }, lado: LADO_DA_OBRA[o.tipo], valor: aproveitaEm(estado, o.tipo, o, o.id, coisas) }));
  const fabricas = estado.industria?.fabricas ?? [];
  const parte = gasta ? Math.min(1, r.energia / gasta) : 1;
  for (const f of fabricas) manchas.push({ canto: { x: f.x, y: f.y }, lado: LADO_DA_FABRICA, valor: parte });
  let ruim: { o: Obra; valor: number } | null = null;
  obras.forEach((o, i) => {
    const { valor } = manchas[i]!;
    if (valor < 1 && (!ruim || valor < ruim.valor)) ruim = { o, valor };
  });
  const sombra = ruim as { o: Obra } | null;
  if (sombra) return { manchas, pior: { onde: { x: sombra.o.x, y: sombra.o.y }, conselho: { tipo: 'mudarObra', obra: sombra.o.id } } };
  if (fabricas.length && (parte < 1 || !r.energia) && obraLiberada(estado, 'placa')) {
    return { manchas, pior: { onde: { x: fabricas[0]!.x, y: fabricas[0]!.y }, conselho: { tipo: 'porObra', obra: 'placa', canto: null } } };
  }
  return { manchas, pior: null };
}

function mapaDoSolo(estado: Estado): MapaColorido {
  const quartos = quartosDeHorta(estado).map(({ quarto, setor }) => ({ canto: quadradoDoQuarto(quarto, 0), setor, forca: estado.natureza?.solo[quarto]?.forca ?? 0 }));
  const manchas: ManchaDoMapa[] = quartos.map(({ canto, forca }) => ({ canto, lado: LADO_DO_QUARTO, valor: forca / SOLO.teto }));
  const liberadas = culturasLiberadas(estado);
  const pode = rotacaoLiberada(estado);
  let pior: (typeof quartos)[number] | null = null;
  for (const q of quartos) if (pode && q.forca < SOLO.teto && !rotacaoDe(q.setor, liberadas) && (!pior || q.forca < pior.forca)) pior = q;
  return { manchas, pior: pior && { onde: pior.canto, conselho: { tipo: 'ligarRotacao', setor: pior.setor.id } } };
}

const DESENHAR: Readonly<Record<Mapa, (estado: Estado) => MapaColorido>> = { agua: mapaDaAgua, energia: mapaDaEnergia, solo: mapaDoSolo };
const vistos = new Map<Mapa, { readonly de: readonly unknown[]; readonly texto: string; readonly mapa: MapaColorido }>();

/** O mesmo objeto enquanto o que o mapa mostra não muda. */
export function mapaColorido(estado: Estado, qual: Mapa): MapaColorido {
  const { campo, natureza } = estado;
  const de =
    qual === 'solo'
      ? [campo?.setores, natureza?.solo, estado.negocio?.licencas, estado.casa]
      : [campo?.setores, natureza?.obras, campo?.arvores, foraDoUso(estado), estado.lotes, qual === 'energia' ? estado.industria?.fabricas : faltaAgua(estado)];
  const antes = vistos.get(qual);
  if (antes && antes.de.every((x, i) => x === de[i])) return antes.mapa;
  const novo = DESENHAR[qual](estado);
  const texto = JSON.stringify(novo);
  const mapa = antes?.texto === texto ? antes.mapa : novo;
  vistos.set(qual, { de, texto, mapa });
  return mapa;
}
