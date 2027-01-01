import { Container, Graphics, Text, type Sprite } from 'pixi.js';
import {
  LADO_DO_LOTE,
  LOTE_DA_SEDE,
  LADO_DO_QUARTO,
  direcaoDoPasso,
  eEstrada,
  loteDoQuadrado,
  noQuintalDaCasa,
  paraMundo,
  quadradoDoQuarto,
  type Ajudante,
  type Arvore,
  type ChaveQuarto,
  type EnderecoLote,
  type EnderecoQuadrado,
  type Estado,
  type NomeDaFigura,
  type PainelDoSetor,
  type Ponto,
  type Setor,
  type TempoDeJogo,
  type VistaDoCampo,
} from '../contratos';
import { DADOS_DAS_ARVORES } from '../dados';
import type { Figuras } from './figuras';
import type { Caixa as CaixaDaPlaca } from './industria';
import { sprite, vestir, type LoteNoMapa } from './lote-no-mapa';
import { erguer } from './obras';
import { CAMINHONETE } from './caminhonete';
import { caixaDe, faixas, moverFrota, tapaCaminho, tratorNaArea, tratorNaVaga, vagas, type Caixa, type DaFrota, type Trator } from './tratores';
import { VAGA } from './viagem';
import { doQuintal, ocupadosDoQuintal } from './arrumacao';
import type { Efeitos } from './efeitos';

/**
 * O CAMPO NO MAPA (Etapa 5): a estrada do jogador, o pomar, o trator, a carreta, as cores dos setores e, de
 * longe, o nome e o que cada um faz. Tudo sai do estado; aqui é só o desenho.
 */

/** Mais longe que isto é a vista da fazenda: setores em cor, com nome. */
export const ZOOM_DE_LONGE = 0.24;

/** O que o sinal de parado sobra da placa, em unidades do mundo no tamanho 1. */
const SOBRA_DO_SINAL = 20;
/** Placas a menos que isto uma da outra continuam coladas. */
const SOBRA_COLADA = 6;
/** Quanto uma placa anda, no máximo, para os lados e para cima ou para baixo, em vezes o tamanho dela. */
const LONGE_NO_MAXIMO = { x: 0.8, y: 1.6 };

/**
 * Afasta as caixas que se cobrem, cada par pelo lado em que menos falta, sem levar nenhuma para longe do lugar
 * dela. Dá sempre o mesmo resultado para a mesma entrada.
 */
export function afastar(caixas: readonly CaixaDaPlaca[]): CaixaDaPlaca[] {
  const postas = caixas.map((c) => ({ ...c }));
  const preso = (v: number, de: number, ate: number) => Math.min(de + ate, Math.max(de - ate, v));
  for (let volta = 0; volta < 40; volta++) {
    let mexeu = false;
    for (let i = 0; i < postas.length; i++) {
      for (let j = i + 1; j < postas.length; j++) {
        const [a, b] = [postas[i]!, postas[j]!];
        const fx = (a.largo + b.largo) / 2 - Math.abs(a.x - b.x);
        const fy = (a.alto + b.alto) / 2 - Math.abs(a.y - b.y);
        if (fx <= 0.5 || fy <= 0.5) continue;
        mexeu = true;
        // Quem pode andar menos manda: a altura é o lado curto de uma placa.
        if (fy / a.alto <= fx / a.largo) {
          const passo = (fy / 2) * (a.y <= b.y ? -1 : 1);
          a.y += passo;
          b.y -= passo;
        } else {
          const passo = (fx / 2) * (a.x <= b.x ? -1 : 1);
          a.x += passo;
          b.x -= passo;
        }
        for (const [c, n] of [[a, i], [b, j]] as const) {
          c.x = preso(c.x, caixas[n]!.x, caixas[n]!.largo * LONGE_NO_MAXIMO.x);
          c.y = preso(c.y, caixas[n]!.y, caixas[n]!.alto * LONGE_NO_MAXIMO.y);
        }
      }
    }
    if (!mexeu) break;
  }
  return postas;
}

/** Os índices em grupos: quem se cobre, ou quase (`sobra`), fica no mesmo, e também quem cobre um deles. */
export function juntar(caixas: readonly CaixaDaPlaca[], sobra: number): number[][] {
  const grupos: number[][] = [];
  const cola = (a: CaixaDaPlaca, b: CaixaDaPlaca) => Math.abs(a.x - b.x) < (a.largo + b.largo) / 2 - 1 + sobra && Math.abs(a.y - b.y) < (a.alto + b.alto) / 2 - 1 + sobra;
  caixas.forEach((c, i) => {
    const perto = grupos.filter((g) => g.some((j) => cola(c, caixas[j]!)));
    for (const g of perto) grupos.splice(grupos.indexOf(g), 1);
    grupos.push([...perto.flat(), i].sort((a, b) => a - b));
  });
  return grupos;
}
/** Mais longe que isto os nomes se cobririam: fica só o desenho do que a área planta. */
const ZOOM_SEM_NOME = 0.13;
export const COR_DO_SETOR = [0xd9694f, 0x4f82bd, 0x6f9e3f, 0xd99a2b, 0x8d63a8, 0x2f9a90, 0xc25683, 0x86705c] as const;
/** Um lugar contado a partir do lote da casa, que é onde a estrada de sempre começa. */
const naSede = (x: number, y: number): Ponto => ({ x: x + LOTE_DA_SEDE.x * LADO_DO_LOTE, y: y + LOTE_DA_SEDE.y * LADO_DO_LOTE });
/** Onde a carreta carrega: abaixo da estrada, fora do caminho da caminhonete e dos tratores. Ela não estaciona: vem pela estrada, carrega e vai. */
export const VAGA_DA_CARRETA: Ponto = naSede(15.5, 11.45);
const LONGE_DA_CARRETA = 45;
/** Perto do fim da estrada ela aparece e some aos poucos, nestes últimos quadrados. */
const NEBLINA = 5;
/** Recém-comprada, vem se mostrar no portão. */
const VISITA_MS = 7000;
const [MEIA_CARRETA, LARGO_DA_CARRETA] = [2.45, 0.72];

/** Os quadrados debaixo de um veículo. */
function cobre(c: Caixa): EnderecoQuadrado[] {
  const lista: EnderecoQuadrado[] = [];
  for (let x = Math.floor(c.x - c.mx); x < c.x + c.mx; x++) for (let y = Math.floor(c.y - c.my); y < c.y + c.my; y++) lista.push({ x, y });
  return lista;
}

/** Tem plantação ou árvore (ou, com `rua`, uma rua) debaixo? */
function ocupado(estado: Estado, c: Caixa, rua = true): boolean {
  const ruas = new Set(rua ? estado.campo?.estradas : []);
  const dasAreas = new Set<ChaveQuarto>(estado.campo?.setores.flatMap((s) => s.quartos));
  return cobre(c).some(({ x, y }) => {
    const l = loteDoQuadrado({ x, y });
    const quarto = `${l.x},${l.y}:${(x - l.x * LADO_DO_LOTE < LADO_DO_QUARTO ? 0 : 1) + (y - l.y * LADO_DO_LOTE < LADO_DO_QUARTO ? 0 : 2)}` as ChaveQuarto;
    if (ruas.has(`${x},${y}`) || dasAreas.has(quarto)) return true;
    return estado.campo?.arvores.some((a) => x >= a.x && x < a.x + 2 && y >= a.y && y < a.y + 2) ?? false;
  });
}

/** A caminhonete, como o trânsito a vê. */
function caminhonete(): { paradas: Caixa[]; passando: Caixa[] } {
  const { lugar, virada, volta } = CAMINHONETE;
  // No cavalo de pau ela varre um pedaço grande na frente da casa.
  if (volta !== undefined) return { paradas: [], passando: [{ ...naSede(9, 9.8), mx: 3.2, my: 2.2 }] };
  const em = naSede(lugar.x, lugar.y);
  if (lugar.x === VAGA.x && lugar.y === VAGA.y) return { paradas: [caixaDe(em, virada, 1.9, 0.7)], passando: [] };
  return { paradas: [], passando: [caixaDe(em, virada, 1.9, 0.7), caixaDe({ x: em.x + virada.x * 3, y: em.y + virada.y * 3 }, virada, 2.5, 0.7)] };
}
/** De quanto em quanto se pergunta de novo por que um trator parou, e quanto fica à vista o ganho de uma rua nova. */
const MOTIVO_MS = 2000;
const GANHO_MS = 7000;
/** Quantos tratores sem motorista e quantos trechos soltos ganham aviso. */
const PARADOS_A_VISTA = 3;
const LETRA = 'Trebuchet MS, Arial, sans-serif';
const PARADO: ReadonlySet<PainelDoSetor['gargalo']> = new Set(['semAjudantes', 'faltaGente', 'semDinheiro', 'paiolCheio', 'faltaAdubo', 'semArvores']);

export interface CenaDoCampo {
  /** Relógio do desenho, em ms. */
  readonly t: number;
  readonly tempo: TempoDeJogo;
  readonly zoom: number;
  lote(endereco: EnderecoLote): LoteNoMapa | null;
  naCamada(p: Ponto): Ponto;
  /** Muda quando as camadas trocam de referência. */
  readonly ancora: string;
  painel(setor: number): PainelDoSetor | null;
  /** Ruas que não chegam na casa, e um ponto de cada trecho para o aviso. */
  readonly soltas: readonly string[];
  readonly trechosSoltos: readonly Ponto[];
  /** Quando a viagem da carreta acaba; `null` fora de viagem. */
  readonly carretaVolta: TempoDeJogo | null;
}

interface NoLote {
  dono: LoteNoMapa;
  readonly casa: Container;
  readonly corpo: Sprite;
  readonly sombra: Sprite;
  readonly sobre: Sprite[];
}

/** A fase da árvore que se desenha: muda, nova, grande e com fruta. */
export function faseDaArvore(a: Arvore, tempo: number): 0 | 1 | 2 | 3 {
  if (tempo >= a.prontaEm) return 3;
  const parte = (tempo - a.plantadaEm) / (DADOS_DAS_ARVORES[a.tipo].crescer * 1000);
  return parte >= 1 ? 2 : parte >= 0.3 ? 1 : 0;
}

export function montarCampo(figuras: Figuras, efeitos: Efeitos, calmo: () => boolean) {
  const estradas = new Container();
  // Cada um no seu grupo: parados, não entram na remontagem de quem anda no mapa.
  const marcas = new Graphics({ isRenderGroup: true });
  const nomes = new Container({ isRenderGroup: true });
  /** Por que um trator parou, a rua que não chega na casa e o que cada área ganhou. */
  const baloes = new Container();
  const arvores = new Map<string, NoLote>();
  const veiculos = new Map<string, NoLote>();
  let vista: VistaDoCampo | null = null;
  let feito = '';
  /** Onde está o trator de cada motorista, para o balão e o toque dele. */
  const motoristas = new Map<number, Ponto>();
  let listaDasEstradas: readonly string[] | undefined;
  let listaDaPrevia: readonly EnderecoQuadrado[] | undefined;
  /** As árvores que já apareceram: a nova sobe do chão. */
  let conhecidas: Set<string> | null = null;
  let tinhaCarreta: boolean | null = null;
  let visita: number | null = null;
  let trocas = 0;
  /** Um por motorista. O jogo abre com cada um onde estaria; depois disso, todos andam. */
  const tratores = new Map<number, Trator>();
  let abriu = false;
  let quando = 0;
  /** As vagas dos tratores: também só quando a fazenda muda. */
  let dasVagas: { de: readonly unknown[]; lugares: readonly Ponto[] } | null = null;
  function lugaresDosTratores(estado: Estado, quantos: number): readonly Ponto[] {
    const de = [estado.campo?.estradas, estado.campo?.setores, estado.campo?.arvores, estado.bichos?.lugares, estado.bichos?.mais, estado.industria?.fabricas, estado.sede, quantos];
    if (dasVagas?.de.every((x, i) => x === de[i])) return dasVagas.lugares;
    // No pátio só atrapalha o que uma fazenda antiga já tinha em cima dele; na beira da estrada, plantação também.
    const doPatio = ocupadosDoQuintal(estado);
    const lugares = vagas(quantos, (c) => (noQuintalDaCasa({ x: Math.floor(c.x), y: Math.floor(c.y) }) ? cobre(c).some((q) => doPatio.has(doQuintal(q).join())) : ocupado(estado, c)));
    dasVagas = { de, lugares };
    return lugares;
  }
  /** Onde a carreta espera: só se refaz a conta quando as ruas ou as áreas mudam. */
  let daVaga: { estradas: readonly string[]; setores: readonly Setor[]; chave: string; em: Ponto } | null = null;
  function vagaDaCarreta(estado: Estado, comTrator: readonly Setor[]): Ponto {
    const campo = estado.campo!;
    const chave = comTrator.map((s) => s.id).join();
    if (daVaga?.estradas === campo.estradas && daVaga.setores === campo.setores && daVaga.chave === chave) return daVaga.em;
    const caixa = (p: Ponto) => caixaDe(p, { x: 1, y: 0 }, MEIA_CARRETA, LARGO_DA_CARRETA);
    // No pátio; se ali passa o caminho de um trator ou alguém plantou, mais adiante.
    const semPlanta = [0, 6, 12, 18, 24, 30].map((x) => ({ x: VAGA_DA_CARRETA.x + x, y: VAGA_DA_CARRETA.y })).filter((p) => !ocupado(estado, caixa(p), false));
    const em = semPlanta.find((p) => comTrator.every((s) => !tapaCaminho(campo.estradas, s, caixa(p)))) ?? semPlanta[0] ?? VAGA_DA_CARRETA;
    daVaga = { estradas: campo.estradas, setores: campo.setores, chave, em };
    return em;
  }
  /** Os tratores parados na porteira sem ninguém: o toque neles leva às áreas. */
  let semMotorista: { n: number; em: Ponto }[] = [];
  const motivos = new Map<number, { em: number; texto: string }>();
  let avisosDosTratores: { em: Ponto; texto: string }[] = [];
  let ganhos: { setor: number; texto: string; ate: number }[] = [];

  /** Só para trator parado: a conta da área é cara, então vale por um tempo. */
  function porQueParou(i: number, setor: number, cena: CenaDoCampo): string {
    const agora = performance.now();
    const velho = motivos.get(i);
    if (velho && agora - velho.em < MOTIVO_MS) return velho.texto;
    const p = cena.painel(setor);
    const texto = p?.gargalo === 'semDinheiro' ? 'Faltam moedas' : p?.gargalo === 'paiolCheio' ? 'Paiol cheio' : p?.plantadas ? 'Esperando crescer' : 'Sem serviço';
    motivos.set(i, { em: agora, texto });
    return texto;
  }

  function porBaloes(estado: Estado, cena: CenaDoCampo): boolean {
    const agora = performance.now();
    ganhos = ganhos.filter((g) => g.ate > agora);
    const lista: { em: Ponto; sobe: number; texto: string; cor: number }[] = [];
    if (cena.zoom >= ZOOM_DE_LONGE) for (const { em, texto } of avisosDosTratores) lista.push({ em, sobe: 135, texto, cor: 0xfbe3a4 });
    for (const em of cena.trechosSoltos) lista.push({ em, sobe: 60, texto: 'Não chega na casa', cor: 0xf3c9b8 });
    for (const g of ganhos) {
      const setor = estado.campo?.setores.find((x) => x.id === g.setor);
      if (setor) lista.push({ em: meioDoSetor(setor), sobe: 40, texto: g.texto, cor: 0xcfe0a4 });
    }
    const tamanho = Math.min(3, Math.max(1, 0.55 / cena.zoom));
    let mudou = false;
    for (const sobra of baloes.children.slice(lista.length)) {
      sobra.destroy({ children: true });
      mudou = true;
    }
    lista.forEach(({ em, sobe, texto, cor }, i) => {
      let balao = baloes.children[i] as Container | undefined;
      const chave = `${texto}:${cor}`;
      if (balao && balao.label !== chave) {
        balao.destroy({ children: true });
        balao = undefined;
      }
      if (!balao) {
        balao = new Container({ label: chave });
        baloes.addChildAt(balao, i);
        const fundo = balao.addChild(new Graphics());
        const letras = balao.addChild(new Text({ text: texto, style: { fontFamily: LETRA, fontSize: 30, fontWeight: '700', fill: '#4a342a' } }));
        letras.anchor.set(0.5);
        fundo.roundRect(-letras.width / 2 - 18, -27, letras.width + 36, 54, 24).fill({ color: cor }).stroke({ color: 0x4a342a, width: 4 });
        mudou = true;
      }
      const p = cena.naCamada(paraMundo(em));
      const y = p.y - sobe;
      if (balao.x !== p.x || balao.y !== y || balao.scale.x !== tamanho) mudou = true;
      balao.position.set(p.x, y);
      balao.scale.set(tamanho);
    });
    return mudou;
  }

  const losango = (cena: CenaDoCampo, x: number, y: number, lado: number) =>
    [{ x, y }, { x: x + lado, y }, { x: x + lado, y: y + lado }, { x, y: y + lado }].flatMap((p) => {
      const c = cena.naCamada(paraMundo(p));
      return [c.x, c.y];
    });

  function porEstradas(estado: Estado, cena: CenaDoCampo): boolean {
    const feitas = estado.campo?.estradas;
    const previa = vista?.estrada;
    const chegou = figuras.enfeite('terra/trilha') !== null;
    const chave = `${cena.ancora}:${chegou}:${trocas}`;
    if (feitas === listaDasEstradas && previa === listaDaPrevia && chave === feito) return false;
    [listaDasEstradas, listaDaPrevia, feito] = [feitas, previa, chave];
    for (const velho of estradas.removeChildren()) velho.destroy();
    if (!chegou) return true;
    const todas = new Set(feitas);
    for (const q of previa ?? []) todas.add(`${q.x},${q.y}`);
    const tem = (x: number, y: number) => todas.has(`${x},${y}`) || eEstrada({ x, y });
    const soltas = new Set(cena.soltas);
    const por = (x: number, y: number, alfa: number) => {
      const mascara = (tem(x + 1, y) ? 1 : 0) + (tem(x, y + 1) ? 2 : 0) + (tem(x - 1, y) ? 4 : 0) + (tem(x, y - 1) ? 8 : 0);
      const peca = figuras.enfeite('terra/trilha', { variacao: (mascara + 0.5) / 16 });
      if (!peca) return;
      const s = estradas.addChild(sprite(peca, cena.naCamada(paraMundo({ x: x + 0.5, y: y + 0.5 }))));
      s.alpha = alfa;
    };
    for (const texto of feitas ?? []) {
      const [x, y] = texto.split(',').map(Number) as [number, number];
      por(x, y, soltas.has(texto) ? 0.4 : 1);
    }
    for (const q of previa ?? []) por(q.x, q.y, 0.7);
    return true;
  }

  const tirar = (mapa: Map<string, NoLote>, chave: string): boolean => {
    const d = mapa.get(chave);
    if (!d) return false;
    if (!d.casa.destroyed) d.casa.destroy({ children: true });
    if (!d.sombra.destroyed) d.sombra.destroy();
    mapa.delete(chave);
    return true;
  };

  /** Põe ou atualiza uma figura dentro do lote em que ela está, na ordem de profundidade. */
  function noLote(mapa: Map<string, NoLote>, chave: string, cena: CenaDoCampo, em: Ponto, nome: NomeDaFigura, pedido: Parameters<Figuras['enfeite']>[1], fundo = 0): { mudou: boolean; novo: NoLote | null } {
    const lote = loteDoQuadrado({ x: Math.floor(em.x), y: Math.floor(em.y) });
    const item = cena.lote(lote);
    const peca = item && figuras.enfeite(nome, pedido);
    if (!item || !peca) return { mudou: tirar(mapa, chave), novo: null };
    let d = mapa.get(chave);
    let mudou = false;
    let novo: NoLote | null = null;
    if (!d || d.casa.destroyed || d.sombra.destroyed) {
      tirar(mapa, chave);
      const casa = new Container();
      d = novo = { dono: item, casa, corpo: casa.addChild(sprite(peca, { x: 0, y: 0 })), sombra: sprite(peca.sombra ?? figuras.miudeza('vazio'), { x: 0, y: 0 }), sobre: [] };
      mapa.set(chave, d);
      mudou = true;
    }
    const local = { x: em.x - lote.x * LADO_DO_LOTE, y: em.y - lote.y * LADO_DO_LOTE };
    const p = paraMundo(local);
    if (d.dono !== item) mudou = true;
    d.dono = item;
    if (d.casa.x !== p.x || d.casa.y !== p.y || d.casa.parent !== item.coisas) mudou = true;
    d.casa.position.copyFrom(p);
    item.encaixar(d.casa, local.x + local.y + fundo);
    if (d.sombra.parent !== item.sombras) item.sombras.addChild(d.sombra);
    d.sombra.position.copyFrom(p);
    if (d.corpo.texture !== peca.textura) mudou = true;
    vestir(d.corpo, peca);
    vestir(d.sombra, peca.sombra ?? figuras.miudeza('vazio'));
    while (d.sobre.length > peca.sobre.length) d.sobre.pop()!.destroy();
    peca.sobre.forEach((r, i) => {
      const s = (d.sobre[i] ??= d.casa.addChild(sprite(r, { x: 0, y: 0 })));
      if (s.texture !== r.textura) mudou = true;
      vestir(s, r);
    });
    return { mudou, novo };
  }

  function porArvores(estado: Estado, cena: CenaDoCampo): boolean {
    let mudou = false;
    const vivas = new Set<string>();
    for (const a of estado.campo?.arvores ?? []) {
      const chave = `${a.x},${a.y}`;
      vivas.add(chave);
      const r = noLote(arvores, chave, cena, { x: a.x + 1, y: a.y + 1 }, `cenario/${a.tipo}${faseDaArvore(a, cena.tempo)}`, undefined);
      mudou = r.mudou || mudou;
      if (r.novo && conhecidas && !conhecidas.has(chave) && !calmo()) erguer(efeitos, r.novo.corpo, r.novo.sombra, { x: r.novo.casa.x + r.novo.dono.coisas.x, y: r.novo.casa.y + r.novo.dono.coisas.y });
    }
    conhecidas = vivas;
    for (const chave of [...arvores.keys()]) if (!vivas.has(chave)) mudou = tirar(arvores, chave) || mudou;
    return mudou;
  }

  function porVeiculos(estado: Estado, cena: CenaDoCampo): boolean {
    let mudou = false;
    const vivos = new Set<string>();
    const campo = estado.campo;
    motoristas.clear();
    if (campo) {
      const dirigem = (estado.gente?.ajudantes ?? []).flatMap((a, i): [Ajudante, number][] => (a.funcao === 'trator' ? [[a, i]] : []));
      const motorista = new Map(dirigem.map(([a, i]) => [a.trator, [a, i] as const]));
      // Na pausa a hora do desenho para, e eles param junto.
      const passou = Math.min(1, Math.max(0, (cena.t - quando) / 1000));
      quando = cena.t;
      avisosDosTratores = [];
      // A carreta primeiro: os tratores precisam saber onde ela está.
      const carros = caminhonete();
      let daCarreta: { em: Ponto; sequencia: 'andando' | 'andandoVazia'; chegando: boolean; nitida: number } | null = null;
      if (tinhaCarreta === false && campo.carreta !== null) visita = cena.t;
      tinhaCarreta = campo.carreta !== null;
      if (campo.carreta !== null) {
        const viagem = campo.viagemDaCarreta;
        const k = viagem && cena.carretaVolta !== null && !calmo() ? Math.min(1, Math.max(0, (cena.tempo - viagem.saiuEm) / (cena.carretaVolta - viagem.saiuEm))) : visita !== null && cena.t - visita < VISITA_MS && !calmo() ? Math.max(0, (cena.t - visita) / VISITA_MS) : null;
        const caixa = (p: Ponto) => caixaDe(p, { x: 1, y: 0 }, MEIA_CARRETA, LARGO_DA_CARRETA);
        if (k !== null) {
          const vaga = vagaDaCarreta(estado, campo.setores.filter((s) => dirigem.some(([a]) => a.setor === s.id)));
          const chegando = k < 0.5;
          // Vem vazia, para no portão, carrega e vai: devagar perto dele.
          const longe = Math.cos(Math.PI * k) ** 2 * LONGE_DA_CARRETA;
          const em = { x: vaga.x + longe, y: vaga.y };
          daCarreta = { em, sequencia: chegando || !viagem ? 'andandoVazia' : 'andando', chegando, nitida: Math.min(1, (LONGE_DA_CARRETA - longe) / NEBLINA) };
          carros.passando.push(caixa(em));
        }
      }

      // Todos os que têm motorista e, sem ninguém, até alguns parados. Cada trator tem sempre a mesma vaga.
      const quantos = campo.tratores.length;
      const parados = campo.tratores.flatMap((_, n) => (motorista.has(n) ? [] : [n])).slice(0, PARADOS_A_VISTA);
      const aVista = campo.tratores.flatMap((_, n) => (motorista.has(n) || parados.includes(n) || tratores.get(n)?.onde === 'voltando' ? [n] : []));
      const lugares = lugaresDosTratores(estado, quantos);
      const frota: DaFrota[] = [];
      for (const n of aVista) {
        const a = motorista.get(n)?.[0];
        const setor = campo.setores.find((s) => s.id === a?.setor) ?? null;
        // Na mesma área, cada um fica com um pedaço.
        const colegas = setor ? dirigem.flatMap(([b]) => (b.setor === setor.id ? [b.trator] : [])) : [];
        const faixa = setor ? faixas(setor, colegas.indexOf(n), colegas.length) : [];
        const temServico = !!a && a.tarefa !== null && faixa.length > 0;
        const vaga = lugares[n]!;
        let t = tratores.get(n);
        if (!t || calmo()) tratores.set(n, (t = setor && temServico && (calmo() || !abriu) ? tratorNaArea(setor, faixa) : tratorNaVaga(n, vaga)));
        frota.push({ t, vaga, setor, faixa, temServico, nivel: campo.tratores[n] ?? 0 });
      }
      for (const n of [...tratores.keys()]) if (!aVista.includes(n)) tratores.delete(n);
      if (!calmo()) moverFrota(frota, passou, { estradas: campo.estradas, ...carros });
      abriu = true;

      semMotorista = [];
      frota.forEach(({ t, setor, temServico }, k) => {
        const n = aVista[k]!;
        const chave = `trator${n}`;
        vivos.add(chave);
        const [a, i] = motorista.get(n) ?? [undefined, -1];
        if (a) motoristas.set(i, t.lugar);
        const andando = !calmo() && t.onde !== 'vaga' && (temServico || t.onde !== 'servico') && t.preso === 0;
        if (!a) {
          if (t.onde === 'vaga') {
            semMotorista.push({ n, em: t.lugar });
            avisosDosTratores.push({ em: t.lugar, texto: 'Sem motorista' });
          }
        } else if (setor && !temServico && !andando) avisosDosTratores.push({ em: t.lugar, texto: porQueParou(i, setor.id, cena) });
        else motivos.delete(i);
        mudou = noLote(veiculos, chave, cena, t.lugar, 'movel/trator', { ms: cena.t, sequencia: andando ? 'andando' : 'parada', direcao: direcaoDoPasso(t.anda.x, t.anda.y) }).mudou || mudou;
      });

      if (daCarreta) {
        vivos.add('carreta');
        const { em, sequencia, chegando, nitida } = daCarreta;
        mudou = noLote(veiculos, 'carreta', cena, em, 'movel/carreta', { ms: cena.t, sequencia, direcao: chegando ? 'NO' : 'SE' }, 1).mudou || mudou;
        const d = veiculos.get('carreta');
        if (d) d.casa.alpha = d.sombra.alpha = nitida;
      }
    }
    for (const chave of [...veiculos.keys()]) if (!vivos.has(chave)) mudou = tirar(veiculos, chave) || mudou;
    return mudou;
  }

  let marcado = '';
  const sinais: Container[] = [];
  /** As placas de área como ficaram no mapa, para o toque achar a certa mesmo afastada do seu lugar. */
  let placas: { setor: number; em: Ponto; caixa: CaixaDaPlaca }[] = [];
  /** Índices das placas que continuaram coladas: dividem um sinal. */
  let coladas: readonly (readonly number[])[] = [];
  let paineis: readonly (PainelDoSetor | null)[] = [];
  let contados: readonly Setor[] | null = null;
  let proximo = 0;
  let contadoEm = 0;
  function porMarcas(estado: Estado, cena: CenaDoCampo): boolean {
    const longe = cena.zoom < ZOOM_DE_LONGE;
    // No mapa colorido, as cores e placas das áreas saem da frente.
    const mapa = vista?.mapa !== undefined && vista.mapa !== 'setores';
    const comNomes = !mapa && (longe || !!vista?.setores);
    const setores = estado.campo?.setores ?? [];
    // A conta de cada setor é cara numa fazenda grande: um de cada vez, para nenhum quadro carregar todas.
    if (comNomes && contados !== setores) [contados, paineis] = [setores, setores.map((s) => cena.painel(s.id))];
    else if (comNomes && setores.length && performance.now() - contadoEm > 250) {
      contadoEm = performance.now(); // a hora do desenho para na pausa
      proximo = (proximo + 1) % setores.length;
      paineis = paineis.with(proximo, cena.painel(setores[proximo]!.id));
    }
    const chave = JSON.stringify([
      cena.ancora,
      comNomes ? Math.round(cena.zoom * 100) : 0,
      comNomes ? setores.map((s) => [s.id, s.cor, s.nome, s.cultura, s.quartos]) : 0,
      comNomes && figuras.enfeite('colheita/alface') !== null,
      vista?.setores ?? false,
      vista?.marcas ?? 0,
    ]);
    // O sinal de parado só aparece e some pela transparência: refazer a placa remontaria o mapa inteiro.
    const sinalizar = (): boolean => {
      let mudou = false;
      for (const grupo of coladas) {
        const parados = grupo.filter((i) => paineis[i] && PARADO.has(paineis[i]!.gargalo));
        for (const i of grupo) {
          const sinal = sinais[i]!;
          const alfa = i === parados[0] ? 1 : 0;
          if (sinal.alpha !== alfa) [sinal.alpha, mudou] = [alfa, true];
          if (!alfa) continue;
          // Um sinal só pelo grupo, com quantas estão paradas.
          const letra = sinal.children[1] as Text;
          const texto = parados.length > 1 ? `${parados.length}` : '!';
          if (letra.text !== texto) [letra.text, mudou] = [texto, true];
        }
      }
      return mudou;
    };
    if (chave === marcado) return sinalizar();
    marcado = chave;
    marcas.clear();
    sinais.length = 0;
    placas = [];
    coladas = [];
    for (const velho of nomes.removeChildren()) velho.destroy({ children: true });
    if (comNomes) {
      setores.forEach((setor) => {
        const cor = COR_DO_SETOR[setor.cor % COR_DO_SETOR.length]!;
        // A terra só ganha cor enquanto se mexe nas áreas. De longe, sem isso, ficam as placas com o nome.
        if (vista?.setores) {
          for (const quarto of setor.quartos) {
            const z = quadradoDoQuarto(quarto, 0);
            marcas.poly(losango(cena, z.x, z.y, LADO_DO_QUARTO)).fill({ color: cor, alpha: longe ? 0.55 : 0.34 }).stroke({ color: cor, width: longe ? 10 : 6 });
          }
        }
        porNome(setor, cena);
      });
      arrumarPlacas(cena);
    }
    for (const m of vista?.marcas ?? []) marcas.poly(losango(cena, m.quadrado.x, m.quadrado.y, m.lado)).fill({ color: m.cor, alpha: 0.4 }).stroke({ color: m.cor, width: 5 });
    sinalizar();
    return true;
  }

  /** O quarto mais perto do meio do setor, que é sempre terra dele. */
  function meioDoSetor(setor: Setor): Ponto {
    const meios = setor.quartos.map((q: ChaveQuarto) => {
      const z = quadradoDoQuarto(q, 0);
      return { x: z.x + 3, y: z.y + 3 };
    });
    const meio = { x: meios.reduce((s, m) => s + m.x, 0) / meios.length, y: meios.reduce((s, m) => s + m.y, 0) / meios.length };
    return meios.reduce((a, b) => (Math.hypot(b.x - meio.x, b.y - meio.y) < Math.hypot(a.x - meio.x, a.y - meio.y) ? b : a));
  }

  /** Placas que se cobrem se afastam; as que continuam coladas dividem um sinal. */
  function arrumarPlacas(cena: CenaDoCampo): void {
    const caixas = afastar(placas.map((p) => p.caixa));
    placas.forEach((p, i) => {
      const [dx, dy] = [caixas[i]!.x - p.caixa.x, caixas[i]!.y - p.caixa.y];
      const placa = nomes.children[i]!;
      placa.position.set(placa.x + dx, placa.y + dy);
      p.em = { x: p.em.x + dx, y: p.em.y + dy };
    });
    coladas = juntar(caixas, SOBRA_COLADA * Math.min(11, Math.max(1, 0.5 / cena.zoom)));
  }

  function porNome(setor: Setor, cena: CenaDoCampo): void {
    const em = meioDoSetor(setor);
    const placa = nomes.addChild(new Container());
    const nome = setor.nome || `${setor.tipo === 'horta' ? 'Horta' : setor.tipo === 'pomar' ? 'Pomar' : 'Pasto'} ${setor.id}`;
    const letras = new Text({ text: nome, style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 30, fontWeight: '700', fill: '#4a342a' } });
    letras.anchor.set(0, 0.5);
    const semNome = cena.zoom < ZOOM_SEM_NOME;
    const icone = figuras.enfeite(`colheita/${setor.tipo === 'pomar' ? 'laranja' : setor.tipo === 'pasto' ? 'leite' : setor.cultura}` as NomeDaFigura);
    const largo = semNome && icone ? 64 : letras.width + (icone ? 56 : 0) + 28;
    placa.addChild(new Graphics()).roundRect(-largo / 2, -28, largo, 56, 22).fill({ color: 0xfbf5e8 }).stroke({ color: COR_DO_SETOR[setor.cor % COR_DO_SETOR.length]!, width: 7 });
    if (icone) {
      const s = placa.addChild(sprite(icone, { x: semNome ? 0 : -largo / 2 + 40, y: 0 }));
      s.scale.set(icone.escala * 1.3);
    }
    letras.position.set(-largo / 2 + (icone ? 70 : 14), 0);
    if (semNome && icone) letras.destroy();
    else placa.addChild(letras);
    {
      const aviso = placa.addChild(new Container());
      sinais.push(aviso);
      aviso.position.set(largo / 2, -28);
      aviso.addChild(new Graphics()).circle(0, 0, 22).fill({ color: 0xc4483a }).stroke({ color: 0xfbf5e8, width: 5 });
      const sinal = aviso.addChild(new Text({ text: '!', style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 30, fontWeight: '900', fill: '#fbf5e8' } }));
      sinal.anchor.set(0.5);
    }
    const p = cena.naCamada(paraMundo(em));
    placa.position.set(p.x, p.y);
    // Do tamanho de se ler até a fazenda caber no celular; mais longe, encolhe junto com ela.
    const escala = Math.min(11, Math.max(1, 0.5 / cena.zoom));
    placa.scale.set(escala);
    placas.push({ setor: setor.id, em: paraMundo(em), caixa: { x: p.x, y: p.y, largo: (largo + SOBRA_DO_SINAL) * escala, alto: 64 * escala } });
  }

  return {
    estradas,
    marcas,
    nomes,
    baloes,
    get vista() {
      return vista;
    },
    motorista: (i: number): Ponto | null => motoristas.get(i) ?? null,
    ver(nova: VistaDoCampo | null): void {
      vista = nova;
      trocas++;
    },
    /** Devolve se o desenho mudou. */
    mover(estado: Estado, cena: CenaDoCampo): boolean {
      let mudou = porEstradas(estado, cena);
      mudou = porArvores(estado, cena) || mudou;
      mudou = porVeiculos(estado, cena) || mudou;
      mudou = porMarcas(estado, cena) || mudou;
      return porBaloes(estado, cena) || mudou;
    },
    /** Uma rua abriu: cada área que ganhou diz quanto, por alguns segundos. */
    ganhou(setores: readonly { readonly id: number; readonly depois: number }[]): void {
      ganhos = setores.map((s) => ({ setor: s.id, texto: `Rua ligada: +${s.depois}%`, ate: performance.now() + GANHO_MS }));
    },
    /** De que área é a placa debaixo do dedo. */
    placaEm(toque: Ponto, naTela: (p: Ponto) => Ponto, zoom: number): number | null {
      let achada: number | null = null;
      let menor = Infinity;
      for (const { setor, em, caixa } of placas) {
        const p = naTela(em);
        const [dx, dy] = [Math.abs(toque.x - p.x), Math.abs(toque.y - p.y)];
        const d = Math.hypot(dx, dy);
        if (dx <= Math.max(22, (caixa.largo / 2) * zoom) && dy <= Math.max(22, (caixa.alto / 2) * zoom) && d < menor) [achada, menor] = [setor, d];
      }
      return achada;
    },
    /** Em qual trator sem motorista (ou no balão dele) está o dedo. */
    tratorParado: (toque: Ponto, naTela: (p: Ponto) => Ponto, zoom: number): number | null => {
      if (zoom < ZOOM_DE_LONGE) return null;
      const longe = ({ em }: { em: Ponto }) => Math.abs(toque.x - naTela(paraMundo(em)).x);
      const debaixo = semMotorista.filter((s) => {
        const p = naTela(paraMundo(s.em));
        return longe(s) < Math.max(24, 80 * zoom) && toque.y < p.y + 20 * zoom && toque.y > p.y - 175 * zoom;
      });
      return debaixo.length ? debaixo.reduce((m, s) => (longe(s) < longe(m) ? s : m)).n : null;
    },
  };
}
