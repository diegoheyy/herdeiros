import { Container, Graphics, Text, type Sprite } from 'pixi.js';
import {
  BOCA_DA_FABRICA,
  COR_DA_MARCA,
  LADO_DA_FABRICA,
  LADO_DO_LOTE,
  TRACO_DA_MARCA,
  loteDoQuadrado,
  paraMundo,
  type EnderecoLote,
  type Estado,
  type Fabrica,
  type IdFabrica,
  type IdProduto,
  type Marca,
  type NomeDaFigura,
  type Ponto,
  type SituacaoDaFabrica,
} from '../contratos';
import type { Efeitos } from './efeitos';
import type { Figuras } from './figuras';
import { sprite, vestir, type LoteNoMapa } from './lote-no-mapa';
import { erguer } from './obras';
import { PORTEIRA } from './sede';

/**
 * AS FÁBRICAS NO MAPA (Etapa 6): o prédio de cada uma, a fumaça e as pás de quem trabalha, o balão de quem
 * parou e a placa da marca na porteira. Tudo sai do estado; aqui é só o desenho.
 */
export interface CenaDaIndustria {
  /** Relógio do desenho, em ms. */
  readonly t: number;
  readonly zoom: number;
  lote(endereco: EnderecoLote): LoteNoMapa | null;
  naCamada(p: Ponto): Ponto;
}

/** A fumaça da arte já vem subida até a chaminé da casa. */
const BOCA_DA_CASA: Ponto = { x: -43, y: -268 };
const LETRA = 'Trebuchet MS, Arial, sans-serif';
const TINTA = 0x4a342a;
/** Na beira da estrada, logo depois da porteira: quem passa com a caminhonete passa por trás dela. */
const PLACA: Ponto = { x: PORTEIRA.x + 2, y: PORTEIRA.y + 1.75 };

interface Desenho {
  dono: LoteNoMapa;
  readonly onde: string;
  readonly casa: Container;
  readonly corpo: Sprite;
  readonly sombra: Sprite;
  /** Pás do moinho ou fumaça. */
  viva: Sprite | null;
}

/** O balão fica a esta altura da fábrica, e os que se cobririam sobem. */
const ALTURA_DO_BALAO = 215;
const FOLGA_DO_BALAO = 6;

/** Um balão visto de frente: o meio dele e o tamanho. */
export interface Caixa {
  readonly x: number;
  readonly y: number;
  readonly largo: number;
  readonly alto: number;
}

/** A altura de cada caixa sem nenhuma cobrir outra: a da frente (mais baixa na tela) fica, e a de trás sobe. */
export function empilhar(caixas: readonly Caixa[]): number[] {
  const alturas = caixas.map((c) => c.y);
  const postas: Caixa[] = [];
  for (const i of caixas.map((_, i) => i).sort((a, b) => caixas[b]!.y - caixas[a]!.y || a - b)) {
    const c = caixas[i]!;
    let y = c.y;
    for (;;) {
      const em = postas.find((o) => Math.abs(o.x - c.x) < (o.largo + c.largo) / 2 && Math.abs(o.y - y) < (o.alto + c.alto) / 2);
      if (!em) break;
      y = em.y - (em.alto + c.alto) / 2 - FOLGA_DO_BALAO;
    }
    alturas[i] = y;
    postas.push({ ...c, y });
  }
  return alturas;
}

const meioDa = (f: Pick<Fabrica, 'x' | 'y'>): Ponto => ({ x: f.x + LADO_DA_FABRICA / 2, y: f.y + LADO_DA_FABRICA / 2 });
const dizer: Record<Exclude<SituacaoDaFabrica['motivo'], 'andando'>, string> = { escolher: 'Pode usar o paiol?', semFila: 'O que fazer?', falta: 'Falta', guardado: 'Guardado para pedido', paiolCheio: 'Paiol cheio' };

/** O rótulo: um círculo da cor da marca com o desenho dela. */
export function desenharSelo(marca: Marca, raio: number): Container {
  const selo = new Container();
  selo.addChild(new Graphics()).circle(0, 0, raio).fill({ color: COR_DA_MARCA[marca.cor]! }).stroke({ color: TINTA, width: Math.max(2, raio * 0.14) });
  const traco = selo.addChild(new Graphics()).svg(`<svg viewBox="0 0 24 24"><path fill="#fbf5e8" d="${TRACO_DA_MARCA[marca.desenho]}"/></svg>`);
  const k = (raio * 1.3) / 24;
  traco.scale.set(k);
  traco.position.set(-12 * k, -12 * k);
  return selo;
}

export function montarIndustria(figuras: Figuras, efeitos: Efeitos, calmo: () => boolean, rua: Container, situacoes: (estado: Estado) => readonly SituacaoDaFabrica[]) {
  const desenhos = new Map<IdFabrica, Desenho>();
  const baloes = new Container();
  const obras = new Set<IdFabrica>();
  let visto: Estado | null = null;
  let lista: readonly SituacaoDaFabrica[] = [];
  let ondeDoBalao: { fabrica: IdFabrica; em: Ponto; largo: number; sobe: number }[] = [];
  let placa: { casa: Container; marca: Marca } | null = null;

  const tirar = (tipo: IdFabrica): boolean => {
    const d = desenhos.get(tipo);
    if (!d) return false;
    if (!d.casa.destroyed) d.casa.destroy({ children: true });
    if (!d.sombra.destroyed) d.sombra.destroy();
    desenhos.delete(tipo);
    return true;
  };

  function porFabrica({ fabrica: f, motivo }: SituacaoDaFabrica, cena: CenaDaIndustria): boolean {
    const meio = meioDa(f);
    const lote = loteDoQuadrado({ x: Math.floor(meio.x), y: Math.floor(meio.y) });
    const item = cena.lote(lote);
    const peca = item && figuras.enfeite(`cenario/${f.tipo}`);
    if (!item || !peca) return tirar(f.tipo);
    const onde = `${f.x},${f.y}`;
    let d = desenhos.get(f.tipo);
    let mudou = false;
    if (!d || d.dono !== item || d.onde !== onde || d.casa.destroyed) {
      tirar(f.tipo);
      const local = { x: meio.x - lote.x * LADO_DO_LOTE, y: meio.y - lote.y * LADO_DO_LOTE };
      const p = paraMundo(local);
      const casa = new Container();
      casa.position.copyFrom(p);
      const corpo = casa.addChild(sprite(peca, { x: 0, y: 0 }));
      const sombra = item.sombras.addChild(sprite(peca.sombra ?? figuras.miudeza('vazio'), p));
      item.encaixar(casa, local.x + local.y);
      d = { dono: item, onde, casa, corpo, sombra, viva: null };
      desenhos.set(f.tipo, d);
      if (obras.delete(f.tipo) && !calmo()) erguer(efeitos, corpo, sombra, { x: p.x + item.coisas.x, y: p.y + item.coisas.y });
      mudou = true;
    }
    const trabalha = motivo === 'andando' && f.fornada !== null;
    const boca = BOCA_DA_FABRICA[f.tipo];
    // As pás ficam sempre ali, e só giram trabalhando; a fumaça só existe com o fogo aceso.
    const viva = f.tipo === 'moinho' ? figuras.enfeite('cenario/pas', { ms: trabalha && !calmo() ? cena.t : 0 }) : boca && trabalha && !calmo() ? figuras.enfeite('cenario/fumaca', { ms: cena.t + f.x * 137 }) : null;
    if (!viva) {
      if (d.viva) mudou = true;
      d.viva?.destroy();
      d.viva = null;
      return mudou;
    }
    d.viva ??= d.casa.addChild(sprite(viva, { x: 0, y: 0 }));
    if (d.viva.texture !== viva.textura) mudou = true;
    vestir(d.viva, viva);
    if (boca) d.viva.position.set(boca.x - BOCA_DA_CASA.x, boca.y - BOCA_DA_CASA.y);
    return mudou;
  }

  function porBaloes(cena: CenaDaIndustria): boolean {
    const parados = lista.filter((s) => s.motivo !== 'andando' && desenhos.has(s.fabrica.tipo));
    const tamanho = Math.min(2.2, Math.max(1, 0.55 / cena.zoom));
    let mudou = false;
    for (const sobra of baloes.children.slice(parados.length)) {
      sobra.destroy({ children: true });
      mudou = true;
    }
    const montados = parados.map((s, i) => {
      const { motivo, falta } = s;
      const produto = motivo === 'falta' && falta ? figuras.enfeite(`colheita/${falta satisfies IdProduto}` as NomeDaFigura) : null;
      const chave = `${motivo}:${produto ? falta : ''}`;
      let balao = baloes.children[i] as Container | undefined;
      if (balao && balao.label !== chave) {
        balao.destroy({ children: true });
        balao = undefined;
      }
      if (!balao) {
        balao = new Container({ label: chave });
        baloes.addChildAt(balao, i);
        const fundo = balao.addChild(new Graphics());
        const letras = balao.addChild(new Text({ text: dizer[motivo as keyof typeof dizer], style: { fontFamily: LETRA, fontSize: 32, fontWeight: '700', fill: '#4a342a' } }));
        const largo = letras.width + 36 + (produto ? 58 : 0);
        letras.anchor.set(0, 0.5);
        letras.position.set(-largo / 2 + 18, 0);
        fundo.roundRect(-largo / 2, -28, largo, 56, 24).fill({ color: 0xfbe3a4 }).stroke({ color: TINTA, width: 4 });
        if (produto) balao.addChild(sprite(produto, { x: largo / 2 - 38, y: 3 })).scale.set(produto.escala * 1.15);
        mudou = true;
      }
      const em = paraMundo(meioDa(s.fabrica));
      return { fabrica: s.fabrica.tipo, em, balao, p: cena.naCamada(em), largo: balao.children[0]!.width };
    });
    const alturas = empilhar(montados.map(({ p, largo }) => ({ x: p.x, y: p.y - ALTURA_DO_BALAO, largo: largo * tamanho, alto: 60 * tamanho })));
    ondeDoBalao = montados.map(({ fabrica, em, balao, p, largo }, i) => {
      const y = alturas[i]!;
      if (balao.x !== p.x || balao.y !== y || balao.scale.x !== tamanho) mudou = true;
      balao.position.set(p.x, y);
      balao.scale.set(tamanho);
      return { fabrica, em, largo, sobe: p.y - y };
    });
    return mudou;
  }

  /** A placa com a marca, em pé ao lado da porteira. */
  function porPlaca(marca: Marca | null): boolean {
    if ((placa?.marca ?? null) === marca) return false;
    placa?.casa.destroy({ children: true });
    placa = null;
    if (!marca) return true;
    const casa = new Container();
    const letras = new Text({ text: marca.nome, style: { fontFamily: LETRA, fontSize: 34, fontWeight: '700', fill: '#4a342a' } });
    // Nome comprido encolhe até caber na tábua.
    const largo = Math.min(270, Math.max(140, letras.width + 92));
    letras.scale.set(Math.min(1, (largo - 92) / letras.width));
    const g = casa.addChild(new Graphics());
    for (const x of [-largo / 2 + 16, largo / 2 - 16]) g.rect(x - 6, -128, 12, 132).fill({ color: 0x987252 }).stroke({ color: TINTA, width: 3 });
    g.roundRect(-largo / 2, -158, largo, 66, 9).fill({ color: 0xf4e3c1 }).stroke({ color: TINTA, width: 4 });
    const selo = casa.addChild(desenharSelo(marca, 25));
    selo.position.set(-largo / 2 + 36, -125);
    letras.anchor.set(0, 0.5);
    letras.position.set(-largo / 2 + 70, -125);
    casa.addChild(letras);
    casa.position.copyFrom(paraMundo(PLACA));
    rua.addChild(casa);
    placa = { casa, marca };
    return true;
  }

  return {
    baloes,
    /** Devolve se o desenho mudou. */
    mover(estado: Estado, cena: CenaDaIndustria): boolean {
      if (visto !== estado) [visto, lista] = [estado, situacoes(estado)];
      let mudou = false;
      const vivas = new Set(lista.map((s) => s.fabrica.tipo));
      for (const tipo of [...desenhos.keys()]) if (!vivas.has(tipo)) mudou = tirar(tipo) || mudou;
      for (const s of lista) mudou = porFabrica(s, cena) || mudou;
      mudou = porPlaca(estado.industria?.marca ?? null) || mudou;
      return porBaloes(cena) || mudou;
    },
    /** Acabou de ser posta: sobe do chão quando o desenho for criado. */
    construir(tipo: IdFabrica): void {
      obras.add(tipo);
    },
    quemEsta(noChao: Ponto, toque: Ponto, naTela: (p: Ponto) => Ponto, zoom: number): { fabrica: IdFabrica; balao: boolean } | null {
      const tamanho = Math.min(2.2, Math.max(1, 0.55 / zoom));
      // Empilhados, os dedos se confundem: vale o que está mais perto.
      let tocado: IdFabrica | null = null;
      let menor = Infinity;
      for (const { fabrica, em, largo, sobe } of ondeDoBalao) {
        const p = naTela(em);
        const [dx, dy] = [Math.abs(toque.x - p.x), Math.abs(toque.y - (p.y - sobe * zoom))];
        if (dx <= Math.max(26, (largo / 2) * tamanho * zoom) && dy <= Math.max(22, 28 * tamanho * zoom) && dy < menor) [tocado, menor] = [fabrica, dy];
      }
      if (tocado) return { fabrica: tocado, balao: true };
      const [x, y] = [Math.floor(noChao.x), Math.floor(noChao.y)];
      const noPe = lista.find(({ fabrica: f }) => x >= f.x && x < f.x + LADO_DA_FABRICA && y >= f.y && y < f.y + LADO_DA_FABRICA);
      if (noPe) return { fabrica: noPe.fabrica.tipo, balao: false };
      // O prédio sobe acima do chão dele: vale tocar na parede e no telhado.
      const alto = lista.find(({ fabrica: f }) => {
        const p = naTela(paraMundo(meioDa(f)));
        return Math.abs(toque.x - p.x) < 95 * zoom && toque.y < p.y && toque.y > p.y - 170 * zoom;
      });
      return alto ? { fabrica: alto.fabrica.tipo, balao: false } : null;
    },
    figura: (tipo: IdFabrica): Sprite | null => {
      const d = desenhos.get(tipo);
      return d && !d.casa.destroyed ? d.corpo : null;
    },
    /** As paradas, para o contorno que chama. */
    chamando(): Sprite[] {
      return ondeDoBalao.flatMap(({ fabrica }) => this.figura(fabrica) ?? []);
    },
  };
}
