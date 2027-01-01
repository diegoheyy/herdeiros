import { Container, Graphics, Text, type Sprite } from 'pixi.js';
import {
  FIGURA_DA_OBRA,
  LADO_DA_OBRA,
  LADO_DO_LOTE,
  OBRAS,
  loteDoQuadrado,
  paraMundo,
  type EnderecoQuadrado,
  type Estado,
  type IdMapa,
  type IdObra,
  type MapaColorido,
  type Obra,
  type Ponto,
  type PreviaDeBicho,
  type Regras,
} from '../contratos';
import type { Efeitos } from './efeitos';
import type { Figuras } from './figuras';
import { sprite, vestir, type LoteNoMapa } from './lote-no-mapa';
import { erguer } from './obras';

/**
 * ÁGUA, ENERGIA E SOLO NO MAPA (Etapa 7): as obras em seus lotes, a prévia com o alcance do irrigador e o
 * mapa colorido com o sinal no pior ponto. Tudo sai do estado; aqui é só o desenho.
 *
 * Para não pesar: um lote só mexe nos filhos quando a obra, o lote ou o nível muda. O que anda troca textura,
 * posição ou transparência.
 */
export interface CenaDaNatureza {
  /** Relógio do desenho, em ms. Para na pausa. */
  readonly t: number;
  readonly zoom: number;
  /** Perto o bastante para se ver gotinha. */
  readonly perto: boolean;
  readonly longe: boolean;
  /** Só há gotinha com água guardada. */
  readonly temAgua: boolean;
  readonly mapa: Exclude<IdMapa, 'setores'> | null;
  readonly ancora: string;
  lote(endereco: EnderecoQuadrado): LoteNoMapa | null;
  naCamada(p: Ponto): Ponto;
  /** Se um ponto do mundo, em quadrados, está na tela: fora dela nada anda. */
  aVista(p: Ponto): boolean;
}

export type PreviaDeObra = PreviaDeBicho & { readonly o: IdObra };
export const ePreviaDeObra = (p: PreviaDeBicho | null): p is PreviaDeObra => p !== null && (OBRAS as readonly string[]).includes(p.o);

/** Do 0 (laranja) ao 1 (verde). */
const RUIM = [0xe3, 0x8d, 0x4f] as const;
const BOM = [0x6f, 0xa8, 0x4a] as const;
export const corDoMapa = (valor: number): number => {
  const k = Math.min(1, Math.max(0, valor));
  return RUIM.reduce((cor, de, i) => cor * 256 + Math.round(de + (BOM[i]! - de) * k), 0);
};

/** Altura e meia largura do que se vê, no zoom 1, para o toque pegar o que sobe do chão. */
const TAMANHO: Readonly<Record<IdObra, readonly [number, number]>> = { poco: [165, 80], caixa: [260, 75], irrigador: [75, 36], placa: [85, 50], catavento: [300, 70], bateria: [65, 45] };
const SUBIDA_MS = 1600;
const GOTAS = 3;
/** De quanto em quanto o irrigador solta água, e por quanto tempo. */
const CICLO_MS = 3200;
const JATO_MS = 1000;

export const meioDaObra = (o: Pick<Obra, 'tipo' | 'x' | 'y'>): Ponto => ({ x: o.x + LADO_DA_OBRA[o.tipo] / 2, y: o.y + LADO_DA_OBRA[o.tipo] / 2 });

interface Desenho {
  readonly dono: LoteNoMapa;
  readonly onde: string;
  readonly casa: Container;
  readonly corpo: Sprite;
  readonly sombra: Sprite;
  pas: Sprite | null;
  gotas: Sprite[];
  /** Até quando ela está subindo: as pás e a água esperam. */
  subindo: number;
}

/** Onde fica o sinal do pior ponto, em quadrados: o meio da mancha, ou da obra que o conselho manda mudar. */
export function lugarDoPior(mapa: MapaColorido, obras: readonly Obra[]): Ponto | null {
  const { pior } = mapa;
  if (!pior) return null;
  const { conselho, onde } = pior;
  const obra = conselho.tipo === 'mudarObra' ? obras.find((o) => o.id === conselho.obra) : undefined;
  if (obra) return meioDaObra(obra);
  const lado = mapa.manchas.find((m) => m.canto.x === onde.x && m.canto.y === onde.y)?.lado ?? 2;
  return { x: onde.x + lado / 2, y: onde.y + lado / 2 };
}

export function montarNatureza(figuras: Figuras, efeitos: Efeitos, calmo: () => boolean, regras: Regras) {
  const desenhos = new Map<number, Desenho>();
  const subir = new Set<number>();
  const cores = new Graphics();
  const marcas = new Graphics();
  const fantasma = new Container();
  const sinal = new Container({ visible: false });
  sinal.addChild(new Graphics()).circle(0, 0, 24).fill({ color: 0xc4483a }).stroke({ color: 0xfbf5e8, width: 5 });
  sinal.addChild(new Text({ text: '!', style: { fontFamily: 'Trebuchet MS, Arial, sans-serif', fontSize: 34, fontWeight: '900', fill: '#fbf5e8' } })).anchor.set(0.5);

  let lista: readonly Obra[] = [];
  let previa: PreviaDeObra | null = null;
  let previaFeita: readonly unknown[] = [];
  let pintadoDe: readonly unknown[] = [];
  let piorEm: Ponto | null = null;

  const tirar = (id: number): boolean => {
    const d = desenhos.get(id);
    if (!d) return false;
    if (!d.casa.destroyed) d.casa.destroy({ children: true });
    if (!d.sombra.destroyed) d.sombra.destroy();
    desenhos.delete(id);
    return true;
  };

  function porObra(o: Obra, cena: CenaDaNatureza): boolean {
    const meio = meioDaObra(o);
    const lote = loteDoQuadrado({ x: Math.floor(meio.x), y: Math.floor(meio.y) });
    const item = cena.lote(lote);
    const antes = desenhos.get(o.id);
    const onde = `${o.x},${o.y}`;
    // Fora da tela o desenho fica guardado com o lote: mexer nele só refaria a lista à toa.
    if (!item) return antes && antes.onde !== onde ? tirar(o.id) : false;
    const peca = figuras.enfeite(FIGURA_DA_OBRA[o.tipo]);
    if (!peca) return false;
    let d = antes;
    let mudou = false;
    if (!d || d.dono !== item || d.onde !== onde || d.casa.destroyed) {
      tirar(o.id);
      const local = { x: meio.x - lote.x * LADO_DO_LOTE, y: meio.y - lote.y * LADO_DO_LOTE };
      const p = paraMundo(local);
      const casa = new Container();
      casa.position.copyFrom(p);
      const corpo = casa.addChild(sprite(peca, { x: 0, y: 0 }));
      const sombra = item.sombras.addChild(sprite(peca.sombra ?? figuras.miudeza('vazio'), p));
      item.encaixar(casa, local.x + local.y);
      d = { dono: item, onde, casa, corpo, sombra, pas: null, gotas: [], subindo: 0 };
      desenhos.set(o.id, d);
      mudou = true;
    }
    if (subir.delete(o.id) && !calmo()) {
      d.subindo = performance.now() + SUBIDA_MS;
      erguer(efeitos, d.corpo, d.sombra, { x: d.casa.x + item.coisas.x, y: d.casa.y + item.coisas.y });
      mudou = true;
    }
    if (o.tipo === 'catavento') mudou = girar(d, o, cena) || mudou;
    else if (o.tipo === 'irrigador') mudou = molhar(d, o, cena) || mudou;
    return mudou;
  }

  function girar(d: Desenho, o: Obra, cena: CenaDaNatureza): boolean {
    let mudou = false;
    const parado = calmo();
    if (d.pas && !cena.aVista(meioDaObra(o))) return false;
    const pas = figuras.enfeite('cenario/pasDoCatavento', { ms: parado ? 0 : cena.t + o.id * 97 });
    if (!pas) return false;
    if (!d.pas) {
      d.pas = d.casa.addChild(sprite(pas, { x: 0, y: 0 }));
      mudou = true;
    } else if (d.pas.texture !== pas.textura) {
      vestir(d.pas, pas);
      mudou = true;
    }
    const alfa = performance.now() < d.subindo ? 0 : 1;
    if (d.pas.alpha !== alfa) [d.pas.alpha, mudou] = [alfa, true];
    return mudou;
  }

  function molhar(d: Desenho, o: Obra, cena: CenaDaNatureza): boolean {
    const fase = (cena.t + o.id * 733) % CICLO_MS;
    const jorra = cena.temAgua && cena.perto && !calmo() && fase < JATO_MS && performance.now() >= d.subindo && cena.aVista(meioDaObra(o));
    if (!d.gotas.length) {
      if (!jorra) return false;
      const gota = figuras.miudeza('gota');
      // Nascem apagadas e ficam ali: depois disso só mudam de lugar e de transparência.
      d.gotas = Array.from({ length: GOTAS * 2 }, () => d.casa.addChild(sprite(gota, { x: 0, y: 0 })));
    }
    let mudou = false;
    d.gotas.forEach((s, i) => {
      const lado = i % 2 ? 1 : -1;
      const k = (fase / JATO_MS) * 1.6 - Math.floor(i / 2) * 0.3;
      const vale = jorra && k >= 0 && k <= 1;
      const alfa = vale ? 1 - k * k * 0.6 : 0;
      if (s.alpha !== alfa) [s.alpha, mudou] = [alfa, true];
      if (!vale) return;
      s.position.set(lado * (26 + 40 * k), -54 - 30 * Math.sin(Math.PI * k) + 44 * k * k);
      mudou = true;
    });
    return mudou;
  }

  const losango = (cena: CenaDaNatureza, x: number, y: number, lado: number) =>
    [{ x, y }, { x: x + lado, y }, { x: x + lado, y: y + lado }, { x, y: y + lado }].flatMap((p) => {
      const c = cena.naCamada(paraMundo(p));
      return [c.x, c.y];
    });

  /** O chão marcado, o fantasma e, no irrigador, o alcance: o que outro já molha fica mais fraco. */
  function porPrevia(estado: Estado, cena: CenaDaNatureza): boolean {
    const peca = previa && figuras.enfeite(FIGURA_DA_OBRA[previa.o]);
    const chave = previa
      ? [previa.o, previa.quadrado.x, previa.quadrado.y, previa.serve, previa.qual, cena.ancora, !!peca, estado.natureza?.obras, estado.lotes]
      : [];
    if (chave.length === previaFeita.length && chave.every((v, i) => v === previaFeita[i])) return false;
    previaFeita = chave;
    marcas.clear();
    for (const velho of fantasma.removeChildren()) velho.destroy();
    if (!previa) return true;
    const { o, quadrado: q, serve, qual } = previa;
    const { alcanca } = regras.previaDaObra(estado, o, q, qual);
    if (alcanca.length) {
      // Quem muda de lugar não conta a si mesmo.
      const { natureza } = estado;
      const outros = qual === undefined || !natureza ? estado : { ...estado, natureza: { ...natureza, obras: natureza.obras.filter((x) => x.id !== qual) } };
      for (const a of alcanca) marcas.poly(losango(cena, a.x, a.y, 1)).fill({ color: 0x3b82b0, alpha: regras.irrigado(outros, a) ? 0.14 : 0.36 }).stroke({ color: 0xfbf5e8, width: 2, alpha: 0.7 });
    }
    const lado = LADO_DA_OBRA[o];
    const cor = serve ? 0x6fa84a : 0xc4483a;
    marcas.poly(losango(cena, q.x, q.y, lado)).fill({ color: cor, alpha: 0.45 }).stroke({ color: cor, width: 6 });
    if (peca) {
      const p = cena.naCamada(paraMundo({ x: q.x + lado / 2, y: q.y + lado / 2 }));
      fantasma.addChild(sprite(peca, p)).alpha = 0.75;
      const pas = o === 'catavento' ? figuras.enfeite('cenario/pasDoCatavento') : null;
      if (pas) fantasma.addChild(sprite(pas, p)).alpha = 0.75;
    }
    return true;
  }

  /** As manchas num `Graphics` só, refeito quando o objeto das regras muda; o sinal só anda e cresce. */
  function porMapa(estado: Estado, cena: CenaDaNatureza): boolean {
    const mapa = cena.mapa && regras.mapaColorido(estado, cena.mapa);
    const chave = mapa ? [mapa, cena.ancora, cena.longe] : [];
    let mudou = false;
    if (chave.length !== pintadoDe.length || !chave.every((v, i) => v === pintadoDe[i])) {
      pintadoDe = chave;
      cores.clear();
      for (const { canto, lado, valor } of mapa ? mapa.manchas : []) {
        const cor = corDoMapa(valor);
        cores.poly(losango(cena, canto.x, canto.y, lado)).fill({ color: cor, alpha: cena.longe ? 0.62 : 0.4 }).stroke({ color: cor, width: cena.longe ? 10 : 6 });
      }
      piorEm = mapa ? lugarDoPior(mapa, estado.natureza?.obras ?? []) : null;
      mudou = true;
    }
    if (!piorEm) {
      if (!sinal.visible) return mudou;
      sinal.visible = false;
      return true;
    }
    const tamanho = Math.min(11, Math.max(1.3, 0.65 / cena.zoom));
    const p = cena.naCamada(paraMundo(piorEm));
    const y = p.y - 34 * tamanho;
    if (!sinal.visible || sinal.x !== p.x || sinal.y !== y || sinal.scale.x !== tamanho) mudou = true;
    sinal.visible = true;
    sinal.position.set(p.x, y);
    sinal.scale.set(tamanho);
    return mudou;
  }

  return {
    /** O mapa colorido, por baixo de tudo que vai por cima. */
    cores,
    /** A prévia: o chão marcado e o fantasma. */
    marcas,
    fantasma,
    sinal,
    /** Devolve se o desenho mudou. */
    mover(estado: Estado, cena: CenaDaNatureza): boolean {
      const obras = estado.natureza?.obras ?? [];
      let mudou = false;
      if (obras !== lista) {
        lista = obras;
        const ids = new Set(obras.map((o) => o.id));
        for (const id of [...desenhos.keys()]) if (!ids.has(id)) mudou = tirar(id) || mudou;
      }
      for (const o of lista) mudou = porObra(o, cena) || mudou;
      mudou = porPrevia(estado, cena) || mudou;
      return porMapa(estado, cena) || mudou;
    },
    previa(nova: PreviaDeObra | null): void {
      previa = nova;
    },
    get temPrevia(): boolean {
      return previa !== null;
    },
    /** Posta, mudada de lugar ou melhorada: sobe do chão quando for desenhada. */
    construir(id: number): void {
      subir.add(id);
    },
    /** A obra debaixo do dedo: o chão dela ou o que sobe acima dele. */
    quemEsta(noChao: Ponto, toque: Ponto, naTela: (p: Ponto) => Ponto, zoom: number): number | null {
      const [x, y] = [Math.floor(noChao.x), Math.floor(noChao.y)];
      const noPe = lista.find((o) => x >= o.x && x < o.x + LADO_DA_OBRA[o.tipo] && y >= o.y && y < o.y + LADO_DA_OBRA[o.tipo]);
      if (noPe) return noPe.id;
      // De duas, a da frente.
      let achada: Obra | null = null;
      for (const o of lista) {
        const p = naTela(paraMundo(meioDaObra(o)));
        const [alto, meia] = TAMANHO[o.tipo];
        if (Math.abs(toque.x - p.x) < meia * zoom && toque.y < p.y && toque.y > p.y - alto * zoom && (!achada || o.x + o.y > achada.x + achada.y)) achada = o;
      }
      return achada?.id ?? null;
    },
    /** Se o dedo caiu no sinal do pior ponto. */
    noPior(toque: Ponto, naTela: (p: Ponto) => Ponto, zoom: number): boolean {
      if (!piorEm || !sinal.visible) return false;
      const tamanho = Math.min(11, Math.max(1.3, 0.65 / zoom));
      const p = naTela(paraMundo(piorEm));
      return Math.hypot(toque.x - p.x, toque.y - (p.y - 34 * tamanho * zoom)) < Math.max(26, 30 * tamanho * zoom);
    },
    figura(id: number): Sprite | null {
      const d = desenhos.get(id);
      return d && !d.casa.destroyed ? d.corpo : null;
    },
    /** As figuras destes tipos que estão na tela, para o destaque do mapa de água. */
    destaques(tipos: readonly IdObra[], cena: Pick<CenaDaNatureza, 'lote'>): Sprite[] {
      return lista.flatMap((o) => {
        const d = desenhos.get(o.id);
        const meio = meioDaObra(o);
        const item = cena.lote(loteDoQuadrado({ x: Math.floor(meio.x), y: Math.floor(meio.y) }));
        return d && !d.casa.destroyed && d.dono === item && tipos.includes(o.tipo) ? [d.corpo] : [];
      });
    },
  };
}
