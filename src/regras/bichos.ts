import {
  LADO_DO_LOTE,
  LADO_DO_QUARTO,
  LUGAR_DO_BICHO,
  TODAS_AS_CULTURAS,
  abrirChave,
  comoTempoDeJogo,
  quadradoDoQuarto,
  type AvisoDeBicho,
  type Bicho,
  type Bichos,
  type ChaveQuarto,
  type EnderecoQuadrado,
  type Estado,
  type IdCriacao,
  type IdCultura,
  type IdLugar,
  type Planta,
  type SituacaoDosBichos,
  type TempoDeJogo,
} from '../contratos';
import {
  ALCANCE_DA_ABELHA,
  BICHOS_POR_LUGAR,
  CABE_POR_BICHO,
  COMIDA,
  CRIACAO,
  FLORES,
  MAX_DE_COLMEIAS,
  MEL_POR_COLMEIA,
  PRECO_DA_COLMEIA,
  SEGUNDOS_PARA_CURTIR,
  SUBIDA_DA_COLMEIA,
  SUBIDA_DO_BICHO,
  UMA_EM,
} from '../dados';

export const CRIACOES: readonly IdCriacao[] = ['vaca', 'porco'];
const LISTA = { vaca: 'vacas', porco: 'porcos' } as const;
const CURTE = SEGUNDOS_PARA_CURTIR * 1000;

export const bichosNovos = (agora: TempoDeJogo): Bichos => ({
  licencas: [],
  lugares: {},
  vacas: [],
  porcos: [],
  colmeias: [],
  reserva: { vaca: null, porco: null },
  pronto: { leite: 0, trufa: 0, mel: 0 },
  esterco: 0,
  curtindoDesde: agora,
  adubo: 0,
});

export const bichosDe = (b: Bichos, qual: IdCriacao): readonly Bicho[] => b[LISTA[qual]];

/** O esterco que já virou adubo até `t`. Contar aos pedaços ou de uma vez dá no mesmo. */
export function curtir(b: Bichos, t: number): Bichos {
  const n = Math.min(b.esterco, Math.floor((t - b.curtindoDesde) / CURTE));
  if (n <= 0) return b;
  return { ...b, esterco: b.esterco - n, adubo: b.adubo + n, curtindoDesde: comoTempoDeJogo(b.curtindoDesde + n * CURTE) };
}

/** Os quadrados onde não se planta: os lugares dos bichos e as caixas de abelha. */
export function ocupados(b: Bichos | undefined): ReadonlySet<string> {
  const casas = new Set<string>();
  if (!b) return casas;
  for (const quarto of Object.values(b.lugares)) {
    for (let i = 0; i < LADO_DO_QUARTO * LADO_DO_QUARTO; i++) {
      const { x, y } = quadradoDoQuarto(quarto, i);
      casas.add(`${x},${y}`);
    }
  }
  for (const { x, y } of b.colmeias) casas.add(`${x},${y}`);
  return casas;
}

export const visitadaPorAbelha = (colmeias: readonly EnderecoQuadrado[], x: number, y: number): boolean =>
  colmeias.some((c) => Math.abs(c.x - x) <= ALCANCE_DA_ABELHA && Math.abs(c.y - y) <= ALCANCE_DA_ABELHA);

/**
 * Quanto sai desta colheita. O "a mais" da abelha é sorte que se repete: sai da hora do plantio e
 * do lugar, então colher agora ou depois, o dedo ou o ajudante, dá o mesmo.
 */
export function rendimento(
  colmeias: readonly EnderecoQuadrado[] | undefined,
  planta: Planta,
  adubado: boolean,
  x: number,
  y: number,
): { quantidade: number; mel: number } {
  const base = adubado ? 2 : 1;
  const sorte = (Math.floor(planta.plantadaEm / 7) + x * 3 + y * 5) % UMA_EM;
  const mais = colmeias?.length && sorte === 0 && FLORES.includes(planta.cultura) && visitadaPorAbelha(colmeias, x, y) ? 1 : 0;
  return { quantidade: base + mais, mel: mais };
}

export const comMel = (b: Bichos, mel: number): Bichos =>
  mel ? { ...b, pronto: { ...b.pronto, mel: Math.max(b.pronto.mel, Math.min(b.pronto.mel + mel, b.colmeias.length * MEL_POR_COLMEIA)) } } : b;

/** Quando o próximo bicho acaba de produzir; `Infinity` se ninguém comeu. */
export function proximoDosBichos(b: Bichos): number {
  let quando = Infinity;
  for (const qual of CRIACOES) {
    for (const { comeu } of b[LISTA[qual]]) if (comeu !== null) quando = Math.min(quando, comeu + CRIACAO[qual].segundos * 1000);
  }
  return quando;
}

/** Quem acaba na hora `t` entrega o produto e o esterco, e fica com fome. */
export function produzir(b: Bichos, t: number, avisar?: (bicho: IdCriacao, numero: number) => void): Bichos {
  let novo = b;
  for (const qual of CRIACOES) {
    const { segundos, da, esterco } = CRIACAO[qual];
    novo[LISTA[qual]].forEach(({ comeu }, numero) => {
      if (comeu === null || comeu + segundos * 1000 > t) return;
      novo = curtir(novo, t);
      novo = {
        ...novo,
        [LISTA[qual]]: novo[LISTA[qual]].with(numero, { comeu: null }),
        pronto: { ...novo.pronto, [da]: novo.pronto[da] + 1 },
        curtindoDesde: novo.esterco ? novo.curtindoDesde : comoTempoDeJogo(t),
        esterco: novo.esterco + esterco,
      };
      avisar?.(qual, numero);
    });
  }
  return novo;
}

/** A comida que sobra acima da reserva: primeiro a preferida de que há mais. */
function comidaDe(qual: IdCriacao, paiol: Readonly<Record<string, number>>, reserva: number): IdCultura | null {
  const come = CRIACAO[qual].come;
  const melhor = (lista: readonly IdCultura[]) => {
    let achou: IdCultura | null = null;
    for (const c of lista) {
      const tem = paiol[c] ?? 0;
      if (tem - reserva >= come && (achou === null || tem > paiol[achou]!)) achou = c;
    }
    return achou;
  };
  return melhor(COMIDA[qual]) ?? (qual === 'porco' ? melhor(TODAS_AS_CULTURAS) : null);
}

/**
 * Todo bicho com fome come, se houver comida e lugar para o que vai produzir. MEXE em `paiol`.
 * Chamada sempre que o paiol ou o lugar mudam: assim ninguém fica com fome ao lado de comida, e a
 * conta não depende de quando se olha.
 */
export function alimentarBichos(
  b: Bichos,
  paiol: Record<string, number>,
  t: number,
  avisar?: (bicho: IdCriacao, numero: number, comida: IdCultura) => void,
): Bichos {
  let novo = b;
  for (const qual of CRIACOES) {
    const reserva = novo.reserva[qual];
    if (reserva === null || !novo.lugares[LUGAR_DO_BICHO[qual]]) continue;
    const { da, come } = CRIACAO[qual];
    const lista = novo[LISTA[qual]];
    let vagas = lista.length * CABE_POR_BICHO - novo.pronto[da];
    for (const bicho of lista) if (bicho.comeu !== null) vagas--;
    for (let numero = 0; numero < lista.length && vagas > 0; numero++) {
      if (novo[LISTA[qual]][numero]!.comeu !== null) continue;
      const comida = comidaDe(qual, paiol, reserva);
      if (!comida) break;
      paiol[comida]! -= come;
      if (!paiol[comida]) delete paiol[comida];
      vagas--;
      novo = { ...novo, [LISTA[qual]]: novo[LISTA[qual]].with(numero, { comeu: comoTempoDeJogo(t) }) };
      avisar?.(qual, numero, comida);
    }
  }
  return novo;
}

const preco = (base: number, subida: number, n: number) => Math.round(base * (1 + subida) ** n);

export const precoDaColmeia = (b: Bichos): number | null =>
  b.licencas.includes('abelha') && b.colmeias.length < MAX_DE_COLMEIAS ? preco(PRECO_DA_COLMEIA, SUBIDA_DA_COLMEIA, b.colmeias.length) : null;

export const precoDoLugar = (b: Bichos, lugar: IdLugar): number | null => {
  const qual: IdCriacao = lugar === 'curral' ? 'vaca' : 'porco';
  return b.licencas.includes(qual) && !b.lugares[lugar] ? CRIACAO[qual].precoDoLugar : null;
};

export const precoDoBicho = (b: Bichos, qual: IdCriacao): number | null => {
  const tem = b[LISTA[qual]].length;
  return b.lugares[LUGAR_DO_BICHO[qual]] && tem < BICHOS_POR_LUGAR ? preco(CRIACAO[qual].precoDoBicho, SUBIDA_DO_BICHO, tem - 1) : null;
};

/** O que vender o lugar (com os bichos) ou a caixa devolve: metade do que custou. */
export function devolveOLugar(b: Bichos, lugar: IdLugar): number {
  const qual: IdCriacao = lugar === 'curral' ? 'vaca' : 'porco';
  let gasto = CRIACAO[qual].precoDoLugar;
  for (let i = 1; i < b[LISTA[qual]].length; i++) gasto += preco(CRIACAO[qual].precoDoBicho, SUBIDA_DO_BICHO, i - 1);
  return Math.floor(gasto / 2);
}
export const devolveAColmeia = (b: Bichos): number => Math.floor(preco(PRECO_DA_COLMEIA, SUBIDA_DA_COLMEIA, b.colmeias.length - 1) / 2);

export function situacaoDosBichos({ bichos }: Estado, agora: TempoDeJogo): SituacaoDosBichos | null {
  if (!bichos) return null;
  const b = curtir(bichos, agora);
  return {
    precoDoLugar: { curral: precoDoLugar(b, 'curral'), chiqueiro: precoDoLugar(b, 'chiqueiro') },
    precoDaColmeia: precoDaColmeia(b),
    precoDoBicho: { vaca: precoDoBicho(b, 'vaca'), porco: precoDoBicho(b, 'porco') },
    adubo: b.adubo,
    esterco: b.esterco,
  };
}

/** Um quarto de um lote do jogador onde caiba um lugar de bicho: dele, sem planta, sem outro lugar ou caixa. */
export function quartoServe(estado: Estado, quarto: ChaveQuarto, lugar: IdLugar, eDoJogador: (q: EnderecoQuadrado) => boolean): boolean {
  const { x, y } = abrirChave(quarto);
  const lote = estado.lotes[`${x},${y}`];
  if (!lote) return false;
  const b = estado.bichos;
  const usados = ocupados(b && { ...b, lugares: Object.fromEntries(Object.entries(b.lugares).filter(([l]) => l !== lugar)) });
  for (let i = 0; i < LADO_DO_QUARTO * LADO_DO_QUARTO; i++) {
    const q = quadradoDoQuarto(quarto, i);
    if (!eDoJogador(q) || usados.has(`${q.x},${q.y}`)) return false;
    const dentro = (((q.y % 12) + 12) % 12) * 12 + (((q.x % 12) + 12) % 12);
    if (lote.quadrados[dentro]!.planta) return false;
  }
  return true;
}

/**
 * Por que algo dos bichos está parado: um aviso por lugar. Com produto esperando, o balão é o do
 * produto, e não este. Todo bicho com fome come na hora se puder: com a ração liberada e lugar para
 * produzir, fome é falta de comida.
 */
export function avisosDosBichos(estado: Estado): AvisoDeBicho[] {
  const b = estado.bichos;
  if (!b) return [];
  const avisos: AvisoDeBicho[] = [];
  for (const qual of CRIACOES) {
    const lugar = LUGAR_DO_BICHO[qual];
    const quarto = b.lugares[lugar];
    if (!quarto || b.pronto[CRIACAO[qual].da] || !b[LISTA[qual]].some((x) => x.comeu === null)) continue;
    avisos.push({ o: lugar, quadrado: quadradoDoQuarto(quarto, 0), motivo: b.reserva[qual] === null ? 'escolher' : 'falta' });
  }
  const temFlor = (c: EnderecoQuadrado): boolean => {
    for (let y = c.y - ALCANCE_DA_ABELHA; y <= c.y + ALCANCE_DA_ABELHA; y++) {
      for (let x = c.x - ALCANCE_DA_ABELHA; x <= c.x + ALCANCE_DA_ABELHA; x++) {
        const lote = estado.lotes[`${Math.floor(x / LADO_DO_LOTE)},${Math.floor(y / LADO_DO_LOTE)}`];
        if (!lote) continue;
        const planta = lote.quadrados[(y - Math.floor(y / LADO_DO_LOTE) * LADO_DO_LOTE) * LADO_DO_LOTE + x - Math.floor(x / LADO_DO_LOTE) * LADO_DO_LOTE]!.planta;
        if (planta && FLORES.includes(planta.cultura)) return true;
      }
    }
    return false;
  };
  if (!b.pronto.mel) for (const c of b.colmeias) if (!temFlor(c)) avisos.push({ o: 'colmeia', quadrado: c, motivo: 'flor' });
  // Adubo pronto que ninguém está usando.
  const usando =
    (estado.gente?.ajudantes.some((a) => a.aduba && a.funcao === 'plantar') ?? false) || Object.values(estado.lotes).some((l) => l!.quadrados.some((q) => q.adubo));
  if (b.adubo > 0 && !usando) avisos.push({ o: 'esterqueira', quadrado: { x: 0, y: 0 }, motivo: 'adubo' });
  return avisos;
}
