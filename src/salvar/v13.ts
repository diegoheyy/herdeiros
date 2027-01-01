import {
  LETRAS_DO_NOME,
  NOMES_DOS_AJUDANTES,
  limparNome,
  BICHOS,
  CHAOS,
  PRODUTOS_DOS_BICHOS,
  ErroDeProgresso,
  FUNCOES,
  MELHORIAS,
  PRODUTOS,
  QUADRADOS_NO_LOTE,
  QUARTOS,
  RACOES,
  TODAS_AS_CULTURAS,
  TRALHAS,
  comoTempoDeJogo,
  eEstrada,
  quadradoDoIndice,
  type Ajudante,
  type Bicho,
  type Bichos,
  type Campo,
  ARVORES,
  CORES_DE_SETOR,
  TIPOS_DE_SETOR,
  CORES_DA_MARCA,
  DESENHOS_DA_MARCA,
  FABRICAS,
  FEITOS,
  limparMarca,
  CULTURAS_NA_ROTACAO,
  METAS_POR_VEZ,
  OBRAS,
  TIPOS_DE_META,
  type IdCultura,
  type Meta,
  type Metas,
  type Natureza,
  type Industria,
  PREDIOS,
  type Sede,
  type EnderecoQuadrado,
  type ChaveLote,
  type ChaveQuarto,
  type Gente,
  type Estado,
  type Galinha,
  type Galinheiro,
  type Lote,
  type Negocio,
  type NiveisDasMelhorias,
  type Quadrado,
  type QuartosDoJogador,
  type Totais,
  type Viagem,
} from '../contratos';
import { DADOS_DAS_CULTURAS, SOLO, SUCATA, VENDE_ACIMA_DE } from '../dados';
import type { FormatoDeProgresso, ProgressoBruto } from './formato';

/**
 * VERSÃO 13 do progresso salvo. Na 12 não havia `natureza` (água, energia e solo), `metas`, planta irrigada, fornada com energia nem rotação. Na 11 o motorista não dizia qual trator era o dele. Na 10 o quintal se comprava em pedaços; agora toda fazenda tem um de 18 x 18, e `sede.quintal` guarda só os pedaços fora dele. Também na 11 nasceu `totais`, que começa a contar vazio. Na 9 não havia `sede` (quintal e prédios fora do lugar). Na 8 não havia `industria` (fábricas, marca e fama) nem o que elas fazem. Na 7 não havia `campo` (setores, estradas, pomar, veículos) nem os níveis dos bichos. Na 6 a casa parava no nível 3 (a pausa e o nome trocado vieram nela). A 4 não tinha `bichos`, adubo na terra nem o ajudante que aduba. A 3 não tinha `gente` (ajudantes). A 1 não tinha `quartos`, `casa`, `galinheiro` nem `viagem`. A 2 não tinha
 * `negocio` (pedidos, paiol, preços, licenças) nem as culturas com licença; o resto é igual.
 *
 * Estes tipos descrevem o que JÁ ESTÁ guardado no aparelho de alguém. Depois de publicada, a
 * versão não muda mais: mudança no `Estado` pede uma versão nova (ver LEIAME.md).
 */
interface CabecalhoV7 {
  /** Sem ela, a casa está como nasceu (versão 10). */
  sede?: Sede;
  /** Sem ela, nenhuma fábrica (versão 9). */
  industria?: Industria;
  /** Sem ele, as regras o criam das áreas dos ajudantes (versão 8). */
  campo?: Campo;
  /** Sem ele, nenhuma licença de bicho. */
  bichos?: Bichos;
  /** Sem ela, ninguém foi contratado. */
  gente?: Gente;
  semente: number;
  /** `pausadoEm`: com ele, o jogo está em pausa (versão 6). */
  relogio: { ultimaHora: number; ajuste: number; pausadoEm?: number };
  moedas: number;
  cesto: Record<string, number>;
  sementes: Record<string, number>;
  melhorias: Record<string, number>;
  /** Na ordem dos quartos: 0, 1, 2, 3. */
  quartos: boolean[];
  casa: number;
  galinheiro: { arrumado: boolean; galinhas: GalinhaV2[]; ovosGuardados: number };
  /** `null`: a caminhonete está na porteira. */
  viagem: { saiuEm: number; itens: Record<string, number>; moedas: number; experiencia?: number; pedido?: boolean } | null;
  /** Sem ele, os pedidos ainda não abriram: as regras o criam, de acordo com o que o jogador já tem. */
  negocio?: Negocio;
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
  planta?: { cultura: string; plantadaEm: number; regadaEm?: number; irrigada?: boolean };
  adubo?: number;
}

export const FORMATO_V13: FormatoDeProgresso = {
  versao: 13,
  conversoes: {
    // Quem já jogava tinha o lote inteiro e plantava milho: continua assim, na casa maior.
    1: ({ cabecalho, lotes }) => {
      const antes = cabecalho as Omit<CabecalhoV7, 'quartos' | 'casa' | 'galinheiro' | 'viagem' | 'negocio' | 'gente' | 'bichos'>;
      const { livres, devolvido } = abrirAEstrada(lotes);
      return {
        cabecalho: {
          ...antes,
          moedas: antes.moedas + devolvido,
          quartos: [true, true, true, true],
          casa: 3,
          galinheiro: { arrumado: false, galinhas: [], ovosGuardados: 0 },
          viagem: null,
        } satisfies CabecalhoV7,
        lotes: livres,
      };
    },
    // Nada muda no que já estava guardado: o que é novo nasce nas regras.
    2: ({ cabecalho, lotes }) => ({ cabecalho, lotes }),
    3: ({ cabecalho, lotes }) => ({ cabecalho, lotes }),
    4: ({ cabecalho, lotes }) => ({ cabecalho, lotes }),
    // A pausa nasce desligada, e o nome trocado, vazio.
    // Quem já tinha passado dos oito aparecia como "Ajudante 9": continua com esse nome.
    5: ({ cabecalho, lotes }) => {
      const { gente, ...resto } = cabecalho as { gente?: { ajudantes?: unknown } };
      if (!gente || !Array.isArray(gente.ajudantes)) return { cabecalho, lotes };
      const ajudantes = gente.ajudantes.map((a: object, i) => (i < NOMES_DOS_AJUDANTES.length ? a : { ...a, nome: `Ajudante ${i + 1}` }));
      return { cabecalho: { ...resto, gente: { ...gente, ajudantes } }, lotes };
    },
    // Nada muda no que estava guardado: só passou a valer casa acima do nível 3, que o jogo antigo recusaria.
    6: ({ cabecalho, lotes }) => ({ cabecalho, lotes }),
    // Os setores nascem nas regras, das áreas de hoje: nada muda no que estava guardado.
    7: ({ cabecalho, lotes }) => ({ cabecalho, lotes }),
    // As fábricas nascem quando o jogador põe a primeira.
    8: ({ cabecalho, lotes }) => ({ cabecalho, lotes }),
    // Tudo continua no lugar de nascença.
    9: ({ cabecalho, lotes }) => ({ cabecalho, lotes }),
    // O quintal vem de graça: volta o que se pagou por ele, e o chão novo da casa fica livre.
    10: comQuintalDeGraca,
    // Cada motorista fica com o trator que já era o dele: até a 11, um para cada, na ordem da lista.
    11: ({ cabecalho, lotes }) => {
      const { gente, campo } = cabecalho as { gente?: { ajudantes: { funcao: string | null }[] }; campo?: { tratores: number[] } };
      if (!gente) return { cabecalho, lotes };
      const ha = campo?.tratores.length ?? 0;
      let n = 0;
      // Motorista a mais que trator não trabalhava: fica sem serviço.
      const ajudantes = gente.ajudantes.map((a) => (a.funcao !== 'trator' ? a : n < ha ? { ...a, trator: n++ } : { ...a, funcao: null, area: [], tarefa: null, cursor: 0, setor: undefined }));
      return { cabecalho: { ...(cabecalho as object), gente: { ...gente, ajudantes } }, lotes };
    },
    // Água, energia e solo nascem nas regras: nada muda no que estava guardado.
    12: ({ cabecalho, lotes }) => ({ cabecalho, lotes }),
  },

  guardarCabecalho(estado: Estado): CabecalhoV7 {
    const { semente, relogio, moedas, cesto, sementes, melhorias, lotes: _lotes, ...novos } = estado;
    const { quartos, casa, galinheiro, viagem, negocio, gente, bichos, campo, industria, natureza, metas, sede, totais, ...sobrou } = novos;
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
      ...(negocio && { negocio: structuredClone(negocio) }),
      ...(gente && { gente: structuredClone(gente) }),
      ...(bichos && { bichos: structuredClone(bichos) }),
      ...(campo && { campo: structuredClone(campo) }),
      ...(industria && { industria: structuredClone(industria) }),
      ...(natureza && { natureza: structuredClone(natureza) }),
      ...(metas && { metas: structuredClone(metas) }),
      ...(sede && { sede: structuredClone(sede) }),
      ...(totais && { totais: structuredClone(totais) }),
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
      relogio: {
        ultimaHora: numero(relogio['ultimaHora'], 'ultimaHora'),
        ajuste: numero(relogio['ajuste'], 'ajuste'),
        ...(relogio['pausadoEm'] !== undefined && { pausadoEm: comoTempoDeJogo(numero(relogio['pausadoEm'], 'pausadoEm')) }),
      },
      moedas: inteiro(c['moedas'], 'moedas'),
      cesto: abrirQuantidades(PRODUTOS, c['cesto'], 'cesto'),
      sementes: abrirQuantidades(TODAS_AS_CULTURAS, c['sementes'], 'sementes'),
      melhorias: abrirMelhorias(c['melhorias']),
      quartos: abrirQuartos(c['quartos']),
      casa: inteiro(c['casa'], 'casa', 1, 1_000_000),
      galinheiro: abrirGalinheiro(c['galinheiro']),
      viagem: abrirViagem(c['viagem']),
      lotes,
      ...(c['negocio'] !== undefined && { negocio: abrirNegocio(c['negocio']) }),
      ...(c['gente'] !== undefined && { gente: abrirGente(c['gente']) }),
      ...(c['bichos'] !== undefined && { bichos: abrirBichos(c['bichos']) }),
      ...(c['campo'] !== undefined && { campo: abrirCampo(c['campo']) }),
      ...(c['industria'] !== undefined && { industria: abrirIndustria(c['industria']) }),
      ...(c['natureza'] !== undefined && { natureza: abrirNatureza(c['natureza']) }),
      ...(c['metas'] !== undefined && { metas: abrirMetas(c['metas']) }),
      ...(c['sede'] !== undefined && { sede: abrirSede(c['sede']) }),
      ...(c['totais'] !== undefined && { totais: abrirTotais(c['totais']) }),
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
        if (cultura) devolvido += DADOS_DAS_CULTURAS[umDe(TODAS_AS_CULTURAS, cultura, chave)].semente;
        mapa[i] = lote.tipos.length;
      }
      return [chave, { ...lote, tipos: [...lote.tipos, { chao: 'limpo' }], mapa }];
    }),
  );
  return { livres, devolvido };
}

/** O quintal da versão 11. Fica escrito aqui: conversão publicada não muda, mesmo que o jogo mude. */
const QUINTAL_DA_V11: readonly string[] = ['1,-1:0', '1,-1:2', '0,-2:2', '0,-2:3', '1,-2:2'];

interface AjudanteV10 {
  funcao: string | null;
  area: string[];
  setor?: number;
  tarefa: { onde: string } | null;
  cursor: number;
}

/**
 * Da versão 10 para a 11:
 * - os pedaços comprados são devolvidos pelo preço que custaram, e os de fora do padrão continuam sendo quintal;
 * - no chão novo da casa, a planta é paga pelo valor da colheita, a tralha vira sucata e o mato some;
 * - as áreas de trabalho perdem esses quartos; área que fica vazia acaba, e quem estava nela fica sem serviço;
 * - os totais começam a contar daqui, vazios;
 * - curral, fábrica, árvore, caixa, rua e prédio mudado não se mexem.
 */
function comQuintalDeGraca({ cabecalho, lotes }: ProgressoBruto): Pick<ProgressoBruto, 'cabecalho' | 'lotes'> {
  const antes = cabecalho as CabecalhoV7;
  const comprados: readonly string[] = antes.sede?.quintal ?? [];
  let moedas = antes.moedas;
  for (let n = 1; n <= comprados.length; n++) moedas += Math.round((1500 * n ** 1.5) / 10) * 10;

  const livres = Object.fromEntries(
    Object.entries(lotes).map(([chave, salvo]) => {
      const lote = salvo as LoteV2;
      const quartos = QUINTAL_DA_V11.filter((q) => q.startsWith(`${chave}:`)).map((q) => Number(q.slice(-1)));
      if (!quartos.length || !Array.isArray(lote?.mapa) || !Array.isArray(lote.tipos)) return [chave, salvo];
      const mapa = lote.mapa.map((tipo, i) => {
        if (!quartos.includes((i % 12 < 6 ? 0 : 1) + (i < 72 ? 0 : 2))) return tipo;
        const { planta, tralha } = lote.tipos[tipo] ?? {};
        if (lote.dono && planta) moedas += DADOS_DAS_CULTURAS[umDe(TODAS_AS_CULTURAS, planta.cultura, chave)].venda;
        if (lote.dono && tralha) moedas += SUCATA[umDe(TRALHAS, tralha, chave)];
        return lote.tipos.length;
      });
      return [chave, { ...lote, tipos: [...lote.tipos, { chao: 'limpo' }], mapa }];
    }),
  );

  const fica = (q: string) => !QUINTAL_DA_V11.includes(q);
  const campo = antes.campo as unknown as { setores: { id: number; quartos: string[] }[] } | undefined;
  const setores = campo?.setores.map((s) => ({ ...s, quartos: s.quartos.filter(fica) })).filter((s) => s.quartos.length);
  const gente = antes.gente as unknown as { ajudantes: AjudanteV10[] } | undefined;
  const ajudantes = gente?.ajudantes.map((a) => {
    const naArea = a.area.filter(fica);
    const noQuintal = a.tarefa !== null && !fica(a.tarefa.onde);
    if (naArea.length === a.area.length && !noQuintal) return a;
    if (a.area.length && !naArea.length) {
      const { setor: _, ...resto } = a;
      return { ...resto, funcao: null, area: [], tarefa: null, cursor: 0 };
    }
    return { ...a, area: naArea, tarefa: noQuintal ? null : a.tarefa, cursor: 0 };
  });

  return {
    cabecalho: {
      ...antes,
      moedas,
      ...(campo && { campo: { ...campo, setores } }),
      ...(gente && { gente: { ...gente, ajudantes } }),
      sede: { predios: {}, ...antes.sede, quintal: comprados.filter(fica) },
      totais: { desde: antes.relogio.ultimaHora, produzido: {}, vendido: {}, recebido: 0 },
    },
    lotes: livres,
  };
}

function guardarQuadrado({ chao, tralha, planta, adubo }: Quadrado): QuadradoV2 {
  return {
    chao,
    ...(adubo && { adubo }),
    ...(tralha && { tralha: tralha.tipo }),
    ...(planta && {
      planta: {
        cultura: planta.cultura,
        plantadaEm: planta.plantadaEm,
        ...(planta.regadaEm !== null && { regadaEm: planta.regadaEm }),
        ...(planta.irrigada && { irrigada: true }),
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
    ...(q['adubo'] !== undefined && { adubo: inteiro(q['adubo'], onde, 1) }),
    tralha: q['tralha'] === undefined ? null : { tipo: umDe(TRALHAS, q['tralha'], onde) },
    planta: planta && {
      cultura: umDe(TODAS_AS_CULTURAS, planta['cultura'], onde),
      plantadaEm: comoTempoDeJogo(numero(planta['plantadaEm'], onde)),
      regadaEm: planta['regadaEm'] === undefined ? null : comoTempoDeJogo(numero(planta['regadaEm'], onde)),
      ...(planta['irrigada'] === true && { irrigada: true as const }),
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
    ...(v['experiencia'] !== undefined && { experiencia: inteiro(v['experiencia'], 'viagem') }),
    ...(v['pedido'] !== undefined && { pedido: v['pedido'] === true }),
  };
}

function abrirNegocio(salvo: unknown): Negocio {
  const n = objeto(salvo, 'negocio');
  const quadro = lista(n['quadro'], 'quadro').map((vaga) => {
    const v = objeto(vaga, 'quadro');
    const p = objeto(v['pedido'], 'pedido');
    return {
      numero: inteiro(v['numero'], 'quadro'),
      chegaEm: comoTempoDeJogo(numero(v['chegaEm'], 'quadro')),
      pedido: {
        itens: abrirQuantidades(PRODUTOS, p['itens'], 'pedido'),
        moedas: inteiro(p['moedas'], 'pedido'),
        experiencia: inteiro(p['experiencia'], 'pedido'),
      },
    };
  });
  if (quadro.length === 0) falhar('quadro vazio');
  return {
    paiol: abrirQuantidades(PRODUTOS, n['paiol'], 'paiol'),
    nivelDoPaiol: inteiro(n['nivelDoPaiol'], 'nivelDoPaiol'),
    experiencia: inteiro(n['experiencia'], 'experiencia'),
    licencas: lista(n['licencas'], 'licencas').map((c) => umDe(TODAS_AS_CULTURAS, c, 'licencas')),
    quadro,
    vendas: Object.fromEntries(
      Object.entries(objeto(n['vendas'], 'vendas')).map(([produto, venda]) => {
        const v = objeto(venda, 'vendas');
        return [
          umDe(PRODUTOS, produto, 'vendas'),
          { peso: inteiro(v['peso'], 'vendas'), em: comoTempoDeJogo(numero(v['em'], 'vendas')) },
        ];
      }),
    ),
  };
}

function abrirGente(salvo: unknown): Gente {
  const g = objeto(salvo, 'gente');
  return {
    alojamento: inteiro(g['alojamento'], 'alojamento'),
    ajudantes: lista(g['ajudantes'], 'ajudantes').map(abrirAjudante),
  };
}

function abrirAjudante(salvo: unknown): Ajudante {
  const a = objeto(salvo, 'ajudante');
  const tarefa = a['tarefa'] === null ? null : objeto(a['tarefa'], 'tarefa');
  const quarto = (valor: unknown): ChaveQuarto =>
    typeof valor === 'string' && /^-?\d+,-?\d+:[0-3]$/.test(valor) ? (valor as ChaveQuarto) : falhar('quarto');
  const nome = a['nome'];
  if (nome !== undefined && (typeof nome !== 'string' || !nome || limparNome(nome) !== nome || Array.from(nome).length > LETRAS_DO_NOME)) falhar('nome');
  return {
    ...(typeof nome === 'string' && { nome }),
    funcao: a['funcao'] === null ? null : umDe(FUNCOES, a['funcao'], 'ajudante'),
    cultura: umDe(TODAS_AS_CULTURAS, a['cultura'], 'ajudante'),
    area: lista(a['area'], 'area').map(quarto),
    nivel: inteiro(a['nivel'], 'ajudante'),
    vendeAcimaDe: a['vendeAcimaDe'] === undefined ? VENDE_ACIMA_DE : inteiro(a['vendeAcimaDe'], 'ajudante', 0, 100),
    tarefa: tarefa && {
      onde: tarefa['onde'] === 'galinheiro' || tarefa['onde'] === 'porteira' || tarefa['onde'] === 'fabrica' ? tarefa['onde'] : quarto(tarefa['onde']),
      casas: lista(tarefa['casas'], 'tarefa').map((c) => inteiro(c, 'tarefa', 0, 35)),
    },
    terminaEm: comoTempoDeJogo(numero(a['terminaEm'], 'ajudante')),
    cursor: inteiro(a['cursor'], 'ajudante'),
    feito: inteiro(a['feito'], 'ajudante'),
    contratadoEm: comoTempoDeJogo(numero(a['contratadoEm'], 'ajudante')),
    ...(a['aduba'] !== undefined && { aduba: a['aduba'] === true }),
    ...(a['setor'] !== undefined && { setor: inteiro(a['setor'], 'setor', 1) }),
    ...(a['trator'] !== undefined && { trator: inteiro(a['trator'], 'trator') }),
  };
}

function abrirBichos(salvo: unknown): Bichos {
  const b = objeto(salvo, 'bichos');
  const lugares = objeto(b['lugares'], 'lugares');
  const bicho = (v: unknown): Bicho => {
    const { comeu } = objeto(v, 'bicho');
    return { comeu: comeu === null ? null : comoTempoDeJogo(numero(comeu, 'bicho')) };
  };
  const casa = (v: unknown): EnderecoQuadrado => {
    const c = objeto(v, 'colmeia');
    return { x: inteiro(c['x'], 'colmeia', -Number.MAX_SAFE_INTEGER), y: inteiro(c['y'], 'colmeia', -Number.MAX_SAFE_INTEGER) };
  };
  const quarto = (v: unknown): ChaveQuarto =>
    typeof v === 'string' && /^-?\d+,-?\d+:[0-3]$/.test(v) ? (v as ChaveQuarto) : falhar('lugares');
  const reserva = objeto(b['reserva'], 'reserva');
  const quanto = (v: unknown) => (v === null ? null : inteiro(v, 'reserva'));
  const pronto = objeto(b['pronto'], 'pronto');
  return {
    licencas: lista(b['licencas'], 'licencas').map((l) => umDe(BICHOS, l, 'licencas')),
    lugares: {
      ...(lugares['curral'] !== undefined && { curral: quarto(lugares['curral']) }),
      ...(lugares['chiqueiro'] !== undefined && { chiqueiro: quarto(lugares['chiqueiro']) }),
    },
    vacas: lista(b['vacas'], 'vacas').map(bicho),
    porcos: lista(b['porcos'], 'porcos').map(bicho),
    colmeias: lista(b['colmeias'], 'colmeias').map(casa),
    reserva: { vaca: quanto(reserva['vaca']), porco: quanto(reserva['porco']) },
    pronto: Object.fromEntries(PRODUTOS_DOS_BICHOS.map((p) => [p, inteiro(pronto[p] ?? 0, 'pronto')])) as unknown as Bichos['pronto'],
    esterco: inteiro(b['esterco'], 'esterco'),
    curtindoDesde: comoTempoDeJogo(numero(b['curtindoDesde'], 'curtindoDesde')),
    adubo: inteiro(b['adubo'], 'adubo'),
    ...(b['mais'] !== undefined && {
      mais: lista(b['mais'], 'mais').map((v) => {
        const m = objeto(v, 'mais');
        return { lugar: umDe(['curral', 'chiqueiro'] as const, m['lugar'], 'mais'), quarto: quarto(m['quarto']), nivel: inteiro(m['nivel'], 'mais') };
      }),
    }),
    ...(b['niveis'] !== undefined && {
      niveis: Object.fromEntries(Object.entries(objeto(b['niveis'], 'niveis')).map(([l, n]) => [umDe(['curral', 'chiqueiro'] as const, l, 'niveis'), inteiro(n, 'niveis')])),
    }),
    ...(b['esterqueira'] !== undefined && { esterqueira: inteiro(b['esterqueira'], 'esterqueira') }),
  };
}

function abrirCampo(salvo: unknown): Campo {
  const c = objeto(salvo, 'campo');
  const quarto = (v: unknown): ChaveQuarto => (typeof v === 'string' && /^-?\d+,-?\d+:[0-3]$/.test(v) ? (v as ChaveQuarto) : falhar('setor'));
  const casa = (v: unknown): string => (typeof v === 'string' && /^-?\d+,-?\d+$/.test(v) ? v : falhar('estrada'));
  const tempo = (v: unknown) => comoTempoDeJogo(numero(v, 'arvore'));
  return {
    setores: lista(c['setores'], 'setores').map((v) => {
      const s = objeto(v, 'setor');
      const nome = s['nome'];
      return {
        id: inteiro(s['id'], 'setor', 1),
        tipo: umDe(TIPOS_DE_SETOR, s['tipo'], 'setor'),
        nome: typeof nome === 'string' && limparNome(nome) === nome ? nome : falhar('setor: nome'),
        cor: inteiro(s['cor'], 'setor', 0, CORES_DE_SETOR - 1),
        quartos: lista(s['quartos'], 'setor').map(quarto),
        cultura: umDe(TODAS_AS_CULTURAS, s['cultura'], 'setor'),
        ...(s['rotacao'] !== undefined && { rotacao: abrirRotacao(s['rotacao']) }),
      };
    }),
    estradas: lista(c['estradas'], 'estradas').map(casa),
    arvores: lista(c['arvores'], 'arvores').map((v) => {
      const a = objeto(v, 'arvore');
      return {
        tipo: umDe(ARVORES, a['tipo'], 'arvore'),
        x: inteiro(a['x'], 'arvore', -Number.MAX_SAFE_INTEGER),
        y: inteiro(a['y'], 'arvore', -Number.MAX_SAFE_INTEGER),
        plantadaEm: tempo(a['plantadaEm']),
        prontaEm: tempo(a['prontaEm']),
      };
    }),
    tratores: lista(c['tratores'], 'tratores').map((n) => inteiro(n, 'tratores')),
    carreta: c['carreta'] === null ? null : inteiro(c['carreta'], 'carreta'),
    viagemDaCarreta: abrirViagem(c['viagemDaCarreta']),
  };
}

function abrirIndustria(salvo: unknown): Industria {
  const i = objeto(salvo, 'industria');
  const fabricas = lista(i['fabricas'], 'fabricas').map((v) => {
    const f = objeto(v, 'fabrica');
    const fornada = f['fornada'] === null ? null : objeto(f['fornada'], 'fornada');
    return {
      tipo: umDe(FABRICAS, f['tipo'], 'fabrica'),
      x: inteiro(f['x'], 'fabrica', -Number.MAX_SAFE_INTEGER),
      y: inteiro(f['y'], 'fabrica', -Number.MAX_SAFE_INTEGER),
      nivel: inteiro(f['nivel'], 'fabrica'),
      fila: lista(f['fila'], 'fila').map((p) => {
        const o = objeto(p, 'fila');
        return { receita: umDe(FEITOS, o['receita'], 'fila'), vezes: inteiro(o['vezes'], 'fila', 1), ...(o['auto'] === true && { auto: true as const }) };
      }),
      fornada: fornada && {
        receita: umDe(FEITOS, fornada['receita'], 'fornada'),
        vezes: inteiro(fornada['vezes'], 'fornada', 1),
        usou: abrirQuantidades(PRODUTOS, fornada['usou'], 'fornada'),
        terminaEm: comoTempoDeJogo(numero(fornada['terminaEm'], 'fornada')),
        ...(fornada['energia'] === true && { energia: true as const }),
        ...(fornada['pronta'] === true && { pronta: true as const }),
      },
      reserva: f['reserva'] === null ? null : inteiro(f['reserva'], 'fabrica'),
    };
  });
  if (new Set(fabricas.map((f) => f.tipo)).size !== fabricas.length) falhar('fabrica repetida');
  const m = i['marca'] === null ? null : objeto(i['marca'], 'marca');
  const nome = m?.['nome'];
  return {
    fabricas,
    marca: m && {
      nome: typeof nome === 'string' && nome && limparMarca(nome) === nome ? nome : falhar('marca: nome'),
      cor: inteiro(m['cor'], 'marca', 0, CORES_DA_MARCA - 1),
      desenho: umDe(DESENHOS_DA_MARCA, m['desenho'], 'marca'),
    },
    fama: inteiro(i['fama'], 'fama'),
  };
}

function abrirRotacao(salvo: unknown): readonly IdCultura[] {
  const culturas = lista(salvo, 'rotacao').map((c) => umDe(TODAS_AS_CULTURAS, c, 'rotacao'));
  if (culturas.length < 2 || culturas.length > CULTURAS_NA_ROTACAO || new Set(culturas).size < culturas.length) falhar('rotacao');
  return culturas;
}

function abrirNatureza(salvo: unknown): Natureza {
  const n = objeto(salvo, 'natureza');
  const obras = lista(n['obras'], 'obras').map((v) => {
    const o = objeto(v, 'obra');
    return {
      id: inteiro(o['id'], 'obra', 1),
      tipo: umDe(OBRAS, o['tipo'], 'obra'),
      x: inteiro(o['x'], 'obra', -Number.MAX_SAFE_INTEGER),
      y: inteiro(o['y'], 'obra', -Number.MAX_SAFE_INTEGER),
      nivel: inteiro(o['nivel'], 'obra'),
    };
  });
  if (new Set(obras.map((o) => o.id)).size !== obras.length) falhar('obra repetida');
  const estoque = (v: unknown) => {
    const e = objeto(v, 'estoque');
    return { quanto: inteiro(e['quanto'], 'estoque'), em: comoTempoDeJogo(numero(e['em'], 'estoque')) };
  };
  return {
    obras,
    agua: estoque(n['agua']),
    energia: estoque(n['energia']),
    solo: Object.fromEntries(
      Object.entries(objeto(n['solo'], 'solo')).map(([quarto, v]) => {
        const s = objeto(v, 'solo');
        if (!/^-?\d+,-?\d+:[0-3]$/.test(quarto)) falhar('solo');
        return [quarto, { forca: inteiro(s['forca'], 'solo', 0, SOLO.teto), ultima: umDe(TODAS_AS_CULTURAS, s['ultima'], 'solo'), vezes: inteiro(s['vezes'], 'solo') }];
      }),
    ),
  };
}

function abrirMetas(salvo: unknown): Metas {
  const m = objeto(salvo, 'metas');
  const ativas = lista(m['ativas'], 'metas').map((v): Meta => {
    const a = objeto(v, 'meta');
    const tipo = umDe(TIPOS_DE_META, a['tipo'], 'meta');
    const comProduto = tipo === 'produzir' || tipo === 'vender';
    return {
      numero: inteiro(a['numero'], 'meta'),
      tipo,
      ...(comProduto && { produto: umDe(PRODUTOS, a['produto'], 'meta') }),
      alvo: inteiro(a['alvo'], 'meta', 1),
      base: inteiro(a['base'], 'meta'),
      moedas: inteiro(a['moedas'], 'meta'),
    };
  });
  const proxima = inteiro(m['proxima'], 'metas');
  if (ativas.length !== METAS_POR_VEZ || new Set(ativas.map((a) => a.numero)).size !== METAS_POR_VEZ || ativas.some((a) => a.numero >= proxima)) falhar('metas');
  const medida = objeto(m['medida'], 'metas');
  return {
    ativas,
    feitas: inteiro(m['feitas'], 'metas'),
    proxima,
    ritmo: inteiro(m['ritmo'], 'metas', 1),
    medida: { recebido: inteiro(medida['recebido'], 'metas'), em: comoTempoDeJogo(numero(medida['em'], 'metas')) },
  };
}

function abrirSede(salvo: unknown): Sede {
  const s = objeto(salvo, 'sede');
  const casa = (v: unknown): number => inteiro(v, 'sede', -Number.MAX_SAFE_INTEGER);
  return {
    quintal: lista(s['quintal'], 'sede').map((v) => (typeof v === 'string' && /^-?\d+,-?\d+:[0-3]$/.test(v) ? (v as ChaveQuarto) : falhar('sede'))),
    predios: Object.fromEntries(
      Object.entries(objeto(s['predios'], 'sede')).map(([id, v]) => {
        const { x, y } = objeto(v, 'sede');
        return [umDe(PREDIOS, id, 'sede'), { x: casa(x), y: casa(y) }];
      }),
    ),
  };
}

function abrirTotais(salvo: unknown): Totais {
  const s = objeto(salvo, 'totais');
  return {
    desde: numero(s['desde'], 'totais'),
    produzido: abrirQuantidades(PRODUTOS, s['produzido'], 'totais'),
    vendido: abrirQuantidades(PRODUTOS, s['vendido'], 'totais'),
    recebido: inteiro(s['recebido'], 'totais'),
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
