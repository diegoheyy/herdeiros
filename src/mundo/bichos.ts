import { Container, Graphics, Text, type Sprite } from 'pixi.js';
import {
  LADO_DA_FABRICA,
  LADO_DO_QUARTO,
  direcaoDoPasso,
  loteDoQuadrado,
  paraMundo,
  quadradoDoQuarto,
  sortear,
  type AvisoDeBicho,
  type Bicho,
  type Bichos,
  type ChaveQuarto,
  type EnderecoLote,
  type EnderecoQuadrado,
  type Estado,
  type IdCriacao,
  type IdLugar,
  type NomeDaFigura,
  type NomeDaSequencia,
  type Ponto,
  type PreviaDeBicho,
  type IdObra,
  type TempoDeJogo,
  PREDIOS,
  type IdPredio,
} from '../contratos';
import { ALCANCE_DA_ABELHA, BICHOS_DESENHADOS, BICHOS_POR_LUGAR, VAGAS_POR_NIVEL_DO_LUGAR } from '../dados';
import type { Efeitos } from './efeitos';
import type { Figuras } from './figuras';
import { mourao, sprite, vestir, type LoteNoMapa } from './lote-no-mapa';
import { erguer } from './obras';

/**
 * OS BICHOS NO MAPA
 *
 * Curral e chiqueiro ocupam um quarto (6 x 6): cerca em volta, abrigo no fundo, cocho e os bichos, cada um no
 * seu canto, para nunca passar por cima de outro nem da cerca. A caixa de abelha ocupa um quadrado. O que há e
 * quem está com fome vem do estado; aqui é só o desenho. As folhas só baixam quando há bicho.
 */
type Onde = IdLugar | 'colmeia' | 'esterqueira';

/** O que o balão escreve quando algo está parado. */
function dizer({ o, motivo }: AvisoDeBicho): string {
  if (motivo === 'escolher') return 'Escolha a comida';
  if (motivo === 'falta') return o === 'curral' ? 'Falta milho ou trigo' : 'Falta comida no paiol';
  return motivo === 'flor' ? 'Sem flor por perto' : 'Escolha o adubo';
}

const LUGARES = [
  { lugar: 'curral', bicho: 'vaca', lista: 'vacas', abrigo: 'cenario/abrigoCurral', figura: 'movel/vaca', produto: 'leite' },
  { lugar: 'chiqueiro', bicho: 'porco', lista: 'porcos', abrigo: 'cenario/abrigoChiqueiro', figura: 'movel/porco', produto: 'trufa' },
] as const;
type DoLugar = (typeof LUGARES)[number];

const ABRIGO: Ponto = { x: 1.6, y: 1.35 };
const COCHO: Ponto = { x: 4.3, y: 1.3 };
const LAMA: Ponto = { x: 3.1, y: 4.1 };
/** Três cantos por duas fileiras, na frente do abrigo. */
const CANTO = { x: 0.5, y: 2.5, largura: 5 / 3, altura: 1.55, folga: 0.42 };
const TURNO_MS = 7000;
/** Quanto a refeição aparece depois de comer. */
const MASTIGA_MS = 8000;

function noCanto(i: number, u: number, v: number): Ponto {
  const [coluna, linha] = [(i + 1) % 3, Math.floor(i / 3) % 2];
  return {
    x: CANTO.x + coluna * CANTO.largura + CANTO.folga + u * (CANTO.largura - 2 * CANTO.folga),
    y: CANTO.y + linha * CANTO.altura + CANTO.folga + v * (CANTO.altura - 2 * CANTO.folga),
  };
}

function ondeAnda(i: number, semente: number, ms: number, tempo: number, { comeu }: Bicho, calmo: boolean): { lugar: Ponto; anda: Ponto; sequencia: NomeDaSequencia } {
  const parado = noCanto(i, 0.5, 0.5);
  const paraFrente = { x: 0, y: 1 };
  if (comeu === null) return { lugar: parado, anda: paraFrente, sequencia: 'comFome' };
  if (calmo || tempo - comeu < MASTIGA_MS) return { lugar: parado, anda: { x: 1, y: 0 }, sequencia: tempo - comeu < MASTIGA_MS ? 'comendo' : 'parada' };
  const t = ms / TURNO_MS + i * 0.41;
  const turno = Math.floor(t);
  const parte = t - turno;
  const parada = (n: number) => noCanto(i, sortear(semente, n, i, 0), sortear(semente, n, i, 1));
  const [de, ate] = [parada(turno), parada(turno + 1)];
  const k = Math.min(1, parte / 0.4);
  return { lugar: { x: de.x + (ate.x - de.x) * k, y: de.y + (ate.y - de.y) * k }, anda: { x: ate.x - de.x, y: ate.y - de.y }, sequencia: parte < 0.4 ? 'andando' : 'parada' };
}

/** Um curral ou chiqueiro no mapa: o primeiro tem a chave do nome; os outros, também a do quarto. */
export interface LugarNoMapa {
  readonly chave: string;
  readonly quarto: ChaveQuarto;
  /** Quais bichos, pela posição na lista, moram aqui. */
  readonly moram: readonly number[];
}

/** Todos os lugares deste tipo. Os bichos se dividem: um para cada lugar, dando a volta enquanto houver vaga. */
export function lugaresNoMapa({ lugares, mais, niveis, vacas, porcos }: Pick<Bichos, 'lugares' | 'mais' | 'niveis' | 'vacas' | 'porcos'>, lugar: IdLugar): LugarNoMapa[] {
  const primeiro = lugares[lugar];
  if (!primeiro) return [];
  const todos = [
    { chave: lugar as string, quarto: primeiro, nivel: niveis?.[lugar] ?? 0 },
    ...(mais ?? []).filter((m) => m.lugar === lugar).map(({ quarto, nivel }) => ({ chave: `${lugar}@${quarto}`, quarto, nivel })),
  ].map((l) => ({ ...l, vagas: BICHOS_POR_LUGAR + l.nivel * VAGAS_POR_NIVEL_DO_LUGAR, moram: [] as number[] }));
  const quantos = (lugar === 'curral' ? vacas : porcos).length;
  for (let i = 0, n = 0, cheios = 0; i < quantos && cheios < todos.length; n++) {
    const l = todos[n % todos.length]!;
    if (l.moram.length >= l.vagas) {
      cheios++;
      continue;
    }
    cheios = 0;
    l.moram.push(i++);
  }
  return todos.map(({ chave, quarto, moram }) => ({ chave, quarto, moram }));
}

export interface CenaDosBichos {
  /** Relógio do desenho, em ms. */
  readonly t: number;
  readonly tempo: TempoDeJogo;
  readonly zoom: number;
  lote(endereco: EnderecoLote): LoteNoMapa | null;
  naCamada(p: Ponto): Ponto;
  /** Muda quando as camadas trocam de referência. */
  readonly ancora: string;
}

/** Um lugar desenhado. `dono` é o lote onde os desenhos estão: refeito o lote, refaz-se o lugar. */
interface Desenho {
  dono: LoteNoMapa;
  onde: string;
  readonly casa: Container;
  readonly sombras: Container;
  readonly pecas: Sprite[];
  principal: Sprite;
  cocho: Sprite | null;
  readonly bichos: { corpo: Sprite; sombra: Sprite }[];
  /** Quantos moram ali, quando não cabem todos no desenho. */
  conta?: Text;
}

const cantoDe = (q: EnderecoQuadrado, lote: EnderecoLote): Ponto => ({ x: q.x - lote.x * 12, y: q.y - lote.y * 12 });

/** A prévia das obras de água e energia é desenhada em `natureza.ts`. */
export type PreviaSemObra = PreviaDeBicho & { readonly o: Exclude<PreviaDeBicho['o'], IdObra> };
const ePredio = (o: string): o is IdPredio => (PREDIOS as readonly string[]).includes(o);
const desenhoDoPredio = (o: IdPredio): NomeDaFigura => (o === 'paiol' ? 'cenario/paiol1' : o === 'alojamento' ? 'cenario/alojamento' : 'cenario/esterqueira');

export function montarBichos(figuras: Figuras, efeitos: Efeitos, calmo: () => boolean, parados: (estado: Estado) => readonly AvisoDeBicho[], esterqueira: () => Ponto) {
  const desenhos = new Map<string, Desenho>();
  const chao = new Graphics();
  const fantasma = new Container();
  const baloes = new Container();
  let previa: PreviaSemObra | null = null;
  let previaDesenhada = '';
  /** O que foi comprado agora e ainda não apareceu: sobe do chão. */
  const obras = new Set<string>();
  /** `texto`: o motivo de estar parado; sem ele, o balão é o do produto esperando. `largo` e `alto` são o que se toca. */
  let ondeDoBalao: { o: Onde; quadrado: EnderecoQuadrado; em: Ponto; texto?: string; sobe: number; largo: number; alto: number }[] = [];
  /** Os avisos só se refazem quando a fazenda muda. */
  let visto: Estado | null = null;
  let avisos: readonly AvisoDeBicho[] = [];

  const tirar = (chave: string): boolean => {
    const d = desenhos.get(chave);
    if (!d) return false;
    if (!d.casa.destroyed) d.casa.destroy({ children: true });
    if (!d.sombras.destroyed) d.sombras.destroy({ children: true });
    desenhos.delete(chave);
    return true;
  };

  /** Uma figura parada dentro do lugar, com a sombra. */
  const por = (d: Desenho, nome: NomeDaFigura, em: Ponto, fundo: number): Sprite | null => {
    const peca = figuras.enfeite(nome);
    if (!peca) return null;
    const p = paraMundo(em);
    const corpo = d.casa.addChild(sprite(peca, p));
    corpo.zIndex = fundo;
    if (peca.sombra) d.sombras.addChild(sprite(peca.sombra, p));
    d.pecas.push(corpo);
    return corpo;
  };

  function criar(item: LoteNoMapa, onde: string, canto: Ponto, fundo: number): Desenho {
    const casa = new Container();
    const sombras = new Container();
    casa.sortableChildren = true;
    casa.position.copyFrom(paraMundo(canto));
    sombras.position.copyFrom(paraMundo(canto));
    item.sombras.addChild(sombras);
    item.encaixar(casa, fundo);
    return { dono: item, onde, casa, sombras, pecas: [], principal: casa as unknown as Sprite, cocho: null, bichos: [] };
  }

  function cercado(d: Desenho): void {
    const lado = LADO_DO_QUARTO;
    for (let k = 0; k < lado; k++) {
      for (const [eixo, em] of [['X', { x: k + 0.5, y: 0 }], ['X', { x: k + 0.5, y: lado }], ['Y', { x: 0, y: k + 0.5 }], ['Y', { x: lado, y: k + 0.5 }]] as const) {
        const peca = figuras.peca(`cenario/cercaNova${eixo}`, { variacao: (k % 3) / 3 });
        const p = paraMundo(em);
        const tramo = d.casa.addChild(sprite(peca, p));
        tramo.zIndex = em.x + em.y;
        if (peca.sombra) d.sombras.addChild(sprite(peca.sombra, p));
        d.pecas.push(tramo);
      }
    }
    const ultimo = d.casa.addChild(sprite(mourao(figuras.peca('cenario/cercaNovaX'), 'X'), paraMundo({ x: lado, y: lado })));
    ultimo.zIndex = lado * 2;
  }

  /** As peças novas sobem do chão, com poeira. */
  function subir(d: Desenho, pecas: readonly Sprite[]): void {
    if (calmo()) return;
    for (const corpo of pecas) {
      const em = { x: corpo.x + d.casa.x + d.dono.coisas.x, y: corpo.y + d.casa.y + d.dono.coisas.y };
      erguer(efeitos, corpo, corpo, em);
    }
  }

  function dosLugares(estado: Estado, cena: CenaDosBichos, qual: DoLugar): boolean {
    let mudou = false;
    const todos = lugaresNoMapa(estado.bichos!, qual.lugar);
    for (const l of todos) mudou = doLugar(estado, cena, qual, l) || mudou;
    const vivos = new Set(todos.map((l) => l.chave));
    for (const chave of [...desenhos.keys()]) if ((chave === qual.lugar || chave.startsWith(`${qual.lugar}@`)) && !vivos.has(chave)) mudou = tirar(chave) || mudou;
    return mudou;
  }

  function doLugar(estado: Estado, cena: CenaDosBichos, qual: DoLugar, { chave, quarto, moram }: LugarNoMapa): boolean {
    const bichos = estado.bichos!;
    const zero = quadradoDoQuarto(quarto, 0);
    const lote = loteDoQuadrado(zero);
    const item = cena.lote(lote);
    if (!item || !figuras.enfeite(qual.abrigo)) return tirar(chave);
    let mudou = false;
    let d = desenhos.get(chave);
    if (!d || d.dono !== item || d.onde !== quarto || d.casa.destroyed) {
      tirar(chave);
      const canto = cantoDe(zero, lote);
      d = criar(item, quarto, canto, canto.x + canto.y + LADO_DO_QUARTO);
      desenhos.set(chave, d);
      if (qual.lugar === 'chiqueiro') {
        const peca = figuras.enfeite('cenario/lama');
        if (peca) d.sombras.addChild(sprite(peca, paraMundo(LAMA)));
      }
      cercado(d);
      d.principal = por(d, qual.abrigo, ABRIGO, ABRIGO.x + ABRIGO.y)!;
      d.cocho = por(d, 'cenario/cocho', COCHO, COCHO.x + COCHO.y);
      if (obras.delete(chave)) subir(d, d.pecas);
      mudou = true;
    }
    const daqui = moram.map((i) => bichos[qual.lista][i]!);
    const lista = daqui.slice(0, BICHOS_DESENHADOS);
    const sobram = daqui.length > lista.length ? `${daqui.length} ${qual.lista}` : '';
    if ((d.conta?.text ?? '') !== sobram) {
      d.conta?.destroy();
      delete d.conta;
      if (sobram) {
        const conta = new Text({ text: sobram, style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 34, fontWeight: '700', fill: '#4a342a', stroke: { color: '#fbf5e8', width: 9, join: 'round' } } });
        conta.anchor.set(0.5, 1);
        const p = paraMundo(ABRIGO);
        conta.position.set(p.x, p.y - 165);
        conta.zIndex = LADO_DO_QUARTO * 2;
        d.conta = d.casa.addChild(conta);
      }
      mudou = true;
    }
    const cocho = figuras.enfeite(lista.some((b) => b.comeu !== null && cena.tempo - b.comeu < MASTIGA_MS) ? 'cenario/cochoCheio' : 'cenario/cocho');
    if (cocho && d.cocho && d.cocho.texture !== cocho.textura) {
      vestir(d.cocho, cocho);
      mudou = true;
    }
    for (const sobra of d.bichos.splice(lista.length)) {
      sobra.corpo.destroy();
      sobra.sombra.destroy();
      mudou = true;
    }
    lista.forEach((bicho, i) => {
      const { lugar, anda, sequencia } = ondeAnda(i, qual.lugar === 'curral' ? 31 : 32, cena.t, cena.tempo, bicho, calmo());
      const peca = figuras.enfeite(qual.figura, { ms: cena.t + i * 311, sequencia, direcao: direcaoDoPasso(anda.x, anda.y) });
      if (!peca) return;
      let desenho = d.bichos[i];
      const novo = !desenho;
      if (!desenho) {
        desenho = d.bichos[i] = { corpo: d.casa.addChild(sprite(peca, { x: 0, y: 0 })), sombra: d.sombras.addChild(sprite(figuras.miudeza('vazio'), { x: 0, y: 0 })) };
        mudou = true;
      }
      const { corpo, sombra } = desenho;
      const p = paraMundo(lugar);
      // Parado, o mapa descansa: só pede desenho novo quando o quadro ou o lugar muda.
      if (corpo.texture !== peca.textura || corpo.x !== p.x || corpo.y !== p.y) mudou = true;
      vestir(corpo, peca);
      corpo.position.set(p.x, p.y);
      corpo.zIndex = lugar.x + lugar.y;
      vestir(sombra, peca.sombra ?? figuras.miudeza('vazio'));
      sombra.position.set(p.x, p.y);
      if (novo && obras.delete(`${qual.lugar}:${moram[i]}`)) subir(d, [corpo]);
    });
    return mudou;
  }

  function dasColmeias(estado: Estado, cena: CenaDosBichos): boolean {
    const { colmeias } = estado.bichos!;
    let mudou = false;
    const vivas = new Set<string>();
    for (const q of colmeias) {
      const chave = `colmeia:${q.x},${q.y}`;
      const lote = loteDoQuadrado(q);
      const item = cena.lote(lote);
      if (!item || !figuras.enfeite('cenario/colmeia')) continue;
      vivas.add(chave);
      let d = desenhos.get(chave);
      if (!d || d.dono !== item || d.casa.destroyed) {
        tirar(chave);
        const canto = cantoDe(q, lote);
        d = criar(item, chave, canto, canto.x + canto.y + 1);
        desenhos.set(chave, d);
        d.principal = por(d, 'cenario/colmeia', { x: 0.5, y: 0.5 }, 1)!;
        if (obras.delete(chave)) subir(d, d.pecas);
        mudou = true;
      }
      for (let i = 0; i < 3; i++) {
        const volta = (calmo() ? 0 : cena.t / 900) + i * 2.1 + q.x;
        const peca = figuras.enfeite('movel/abelha', { ms: cena.t + i * 97, sequencia: 'parada', direcao: direcaoDoPasso(-Math.sin(volta), Math.cos(volta)) });
        if (!peca) break;
        const abelha = (d.bichos[i] ??= { corpo: d.casa.addChild(sprite(peca, { x: 0, y: 0 })), sombra: d.sombras.addChild(sprite(figuras.miudeza('vazio'), { x: 0, y: 0 })) }).corpo;
        const p = paraMundo({ x: 0.5 + 0.55 * Math.cos(volta), y: 0.5 + 0.55 * Math.sin(volta) });
        const alto = p.y - 62 - 14 * Math.sin(volta * 2.7);
        if (abelha.texture !== peca.textura || abelha.x !== p.x || abelha.y !== alto) mudou = true;
        vestir(abelha, peca);
        abelha.position.set(p.x, alto);
        abelha.zIndex = 2;
      }
    }
    for (const chave of [...desenhos.keys()]) if (chave.startsWith('colmeia:') && !vivas.has(chave)) mudou = tirar(chave) || mudou;
    return mudou;
  }

  /** O que está pronto para recolher, ou o motivo de estar parado, num balão por cima do lugar. */
  function avisar(estado: Estado, cena: CenaDosBichos): boolean {
    const b = estado.bichos!;
    if (visto !== estado) [visto, avisos] = [estado, parados(estado)];
    ondeDoBalao = [];
    const tamanho = Math.min(2.2, Math.max(1, 0.55 / cena.zoom));
    const noLugar = (q: EnderecoQuadrado) => paraMundo({ x: q.x + ABRIGO.x, y: q.y + ABRIGO.y });
    const noQuadrado = (q: EnderecoQuadrado) => paraMundo({ x: q.x + 0.5, y: q.y + 0.5 });
    const doProduto = (o: Onde, quadrado: EnderecoQuadrado, em: Ponto, sobe: number) => ondeDoBalao.push({ o, quadrado, em, sobe, largo: 90, alto: 90 });
    for (const { lugar, produto } of LUGARES) {
      const quarto = b.lugares[lugar];
      if (!quarto || !b.pronto[produto]) continue;
      const q = quadradoDoQuarto(quarto, 0);
      doProduto(lugar, q, noLugar(q), 150);
    }
    if (b.pronto.mel && b.colmeias[0]) doProduto('colmeia', b.colmeias[0], noQuadrado(b.colmeias[0]), 110);
    for (const aviso of avisos) {
      const { o, quadrado } = aviso;
      const texto = dizer(aviso);
      const em = o === 'esterqueira' ? esterqueira() : o === 'colmeia' ? noQuadrado(quadrado) : noLugar(quadrado);
      ondeDoBalao.push({ o, quadrado, em, texto, sobe: o === 'curral' || o === 'chiqueiro' ? 170 : 130, largo: texto.length * 17 + 36, alto: 56 });
    }

    let mudou = false;
    for (const sobra of baloes.children.slice(ondeDoBalao.length)) {
      sobra.destroy({ children: true });
      mudou = true;
    }
    ondeDoBalao.forEach(({ o, em, texto, sobe, largo, alto }, i) => {
      const produto = o === 'colmeia' ? 'mel' : o === 'curral' ? 'leite' : 'trufa';
      const peca = texto ? null : figuras.enfeite(`colheita/${produto}`);
      // Sem o desenho ainda (ele baixa depois), o balão guarda o lugar na fila, escondido.
      const chave = texto ?? produto;
      let balao = baloes.children[i] as Container | undefined;
      if (balao && balao.label !== chave) {
        balao.destroy({ children: true });
        balao = undefined;
      }
      if (!balao) {
        balao = new Container({ label: chave });
        baloes.addChildAt(balao, i);
        const fundo = balao.addChild(new Graphics());
        if (texto) {
          const letras = balao.addChild(new Text({ text: texto, style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 32, fontWeight: '700', fill: '#4a342a' } }));
          letras.anchor.set(0.5);
          fundo.roundRect(-letras.width / 2 - 18, -alto / 2, letras.width + 36, alto, 24).fill({ color: 0xfbe3a4 }).stroke({ color: 0x4a342a, width: 4 });
        } else {
          fundo.circle(0, -16, 40).fill({ color: 0xfbf5e8 }).stroke({ color: 0x4a342a, width: 4 });
          balao.addChild(sprite(figuras.miudeza('vazio'), { x: 0, y: 0 }));
        }
        mudou = true;
      }
      if (peca) {
        const desenho = balao.children[1] as Sprite;
        if (desenho.texture !== peca.textura) {
          vestir(desenho, peca, 1.5);
          desenho.position.y = -9;
          mudou = true;
        }
      }
      const p = cena.naCamada(em);
      const [x, y] = [p.x, p.y - sobe];
      if (balao.x !== x || balao.y !== y || balao.scale.x !== tamanho) mudou = true;
      balao.position.set(x, y);
      balao.scale.set(tamanho);
      balao.visible = Boolean(texto || peca);
      ondeDoBalao[i]!.largo = largo;
    });
    return mudou;
  }

  const losango = (cena: CenaDosBichos, x: number, y: number, largura: number, altura: number) =>
    [{ x, y }, { x: x + largura, y }, { x: x + largura, y: y + altura }, { x, y: y + altura }].flatMap((p) => {
      const c = cena.naCamada(paraMundo(p));
      return [c.x, c.y];
    });

  /** A prévia do que vai ser posto: o chão marcado, o desenho meio apagado e, na abelha, o alcance. */
  function mostrarPrevia(cena: CenaDosBichos): boolean {
    const chave = previa ? `${previa.o}:${previa.quadrado.x},${previa.quadrado.y}:${previa.serve}:${cena.ancora}:${!!figuras.enfeite(previa.o === 'colmeia' || previa.o === 'curral' || previa.o === 'chiqueiro' ? 'cenario/colmeia' : ePredio(previa.o) ? desenhoDoPredio(previa.o) : 'cenario/moinho')}` : '';
    if (chave === previaDesenhada) return false;
    previaDesenhada = chave;
    chao.clear();
    for (const velho of fantasma.removeChildren()) velho.destroy();
    if (!previa) return true;
    const { o, quadrado: q, serve } = previa;
    const eLugar = o === 'curral' || o === 'chiqueiro';
    const lado = o === 'colmeia' ? 1 : eLugar ? LADO_DO_QUARTO : LADO_DA_FABRICA;
    const cor = serve ? 0x6fa84a : 0xc4483a;
    chao.poly(losango(cena, q.x, q.y, lado, lado)).fill({ color: cor, alpha: 0.4 }).stroke({ color: cor, width: 6 });
    if (o === 'colmeia') {
      const n = ALCANCE_DA_ABELHA * 2 + 1;
      chao.poly(losango(cena, q.x - ALCANCE_DA_ABELHA, q.y - ALCANCE_DA_ABELHA, n, n)).fill({ color: 0xefc65f, alpha: 0.2 }).stroke({ color: 0xd9981c, width: 6 });
    }
    const nome = o === 'colmeia' ? 'cenario/colmeia' : o === 'curral' ? 'cenario/abrigoCurral' : o === 'chiqueiro' ? 'cenario/abrigoChiqueiro' : ePredio(o) ? desenhoDoPredio(o) : (`cenario/${o}` as const);
    const peca = figuras.enfeite(nome);
    if (peca) {
      const em = !eLugar ? { x: q.x + lado / 2, y: q.y + lado / 2 } : { x: q.x + ABRIGO.x, y: q.y + ABRIGO.y };
      fantasma.addChild(sprite(peca, cena.naCamada(paraMundo(em)))).alpha = 0.75;
    }
    return true;
  }

  return {
    chao,
    fantasma,
    baloes,
    /** Devolve se o desenho mudou. */
    mover(estado: Estado, cena: CenaDosBichos): boolean {
      let mudou = mostrarPrevia(cena);
      if (!estado.bichos) {
        for (const chave of [...desenhos.keys()]) mudou = tirar(chave) || mudou;
        for (const sobra of baloes.removeChildren()) {
          sobra.destroy({ children: true });
          mudou = true;
        }
        ondeDoBalao = [];
        return mudou;
      }
      for (const qual of LUGARES) mudou = dosLugares(estado, cena, qual) || mudou;
      mudou = dasColmeias(estado, cena) || mudou;
      return avisar(estado, cena) || mudou;
    },
    previa(nova: PreviaSemObra | null): void {
      previa = nova;
    },
    /** `onde`: a chave do lugar (`LugarNoMapa`); para a caixa, `colmeia:x,y`; para um bicho novo, `curral:numero`. */
    construir(onde: string): void {
      obras.add(onde);
    },
    bichoNovo(bicho: IdCriacao, numero: number): void {
      obras.add(`${bicho === 'vaca' ? 'curral' : 'chiqueiro'}:${numero}`);
    },
    /** O que está debaixo do dedo: o balão, o quarto de um lugar ou uma caixa. */
    quemEsta(estado: Estado, noChao: Ponto, toque: Ponto, naTela: (p: Ponto) => Ponto, zoom: number): { o: Onde; quadrado: EnderecoQuadrado; balao?: true } | null {
      const b = estado.bichos;
      if (!b) return null;
      const tamanho = Math.min(2.2, Math.max(1, 0.55 / zoom));
      for (const { o, quadrado, em, texto, sobe, largo, alto } of ondeDoBalao) {
        const p = naTela(em);
        // O balão do produto é desenhado um pouco acima do ponto dele.
        const meio = p.y - (sobe + (texto ? 0 : 16 * tamanho)) * zoom;
        const [meia, metade] = [Math.max(26, (largo / 2) * tamanho * zoom), Math.max(22, (alto / 2) * tamanho * zoom)];
        if (Math.abs(toque.x - p.x) <= meia && Math.abs(toque.y - meio) <= metade) return { o, quadrado, balao: true };
      }
      const q = { x: Math.floor(noChao.x), y: Math.floor(noChao.y) };
      for (const { lugar } of LUGARES) {
        for (const { quarto } of lugaresNoMapa(b, lugar)) {
          const z = quadradoDoQuarto(quarto, 0);
          if (q.x >= z.x && q.x < z.x + LADO_DO_QUARTO && q.y >= z.y && q.y < z.y + LADO_DO_QUARTO) return { o: lugar, quadrado: z };
        }
      }
      const caixa = b.colmeias.find((c) => c.x === q.x && c.y === q.y);
      return caixa ? { o: 'colmeia', quadrado: caixa } : null;
    },
    /** A figura principal, para o contorno. */
    figura(o: Onde, quadrado: EnderecoQuadrado): Sprite | null {
      if (o === 'esterqueira') return null;
      const noQuarto = (d: Desenho) => {
        const z = quadradoDoQuarto(d.onde as ChaveQuarto, 0);
        return z.x === quadrado.x && z.y === quadrado.y;
      };
      const d = o === 'colmeia' ? desenhos.get(`colmeia:${quadrado.x},${quadrado.y}`) : [...desenhos].find(([chave, d]) => (chave === o || chave.startsWith(`${o}@`)) && noQuarto(d))?.[1];
      return d && !d.casa.destroyed ? d.principal : null;
    },
    /** Os lugares com coisa esperando, para o contorno que chama. */
    chamando(): Sprite[] {
      return ondeDoBalao.flatMap(({ o, quadrado }) => (o === 'esterqueira' ? [] : (this.figura(o, quadrado) ?? [])));
    },
  };
}
