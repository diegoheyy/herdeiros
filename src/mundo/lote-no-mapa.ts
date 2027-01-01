import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import {
  LADO_DO_LOTE,
  LOTE_DA_SEDE,
  QUADRADOS_NO_LOTE,
  QUARTOS,
  LADO_DO_QUARTO,
  cantoDoQuarto,
  chaveDoLote,
  eEstrada,
  mesmoLugar,
  noQuintalDaCasa,
  paraMundo,
  quadradoDoIndice,
  sortear,
  type ChaveLote,
  type EnderecoLote,
  type FaseDaPlanta,
  type IdCultura,
  type Lote,
  type Ponto,
  type Quadrado,
  type QuartosDoJogador,
  type Regras,
  type TempoDeJogo,
} from '../contratos';
import { cantoDoLote } from './camera';
import { cercaNaBorda, mouraoQueFalta, type Cerca, type Lado, type Terreno } from './cercas';
import type { Figuras, Peca, PecaComSombra } from './figuras';
import { alturaDoMato } from './gerador';
import { ZOOM_DE_LONGE, lugarDoAviso, manchas, repartir } from './manchas';
import { precoCurto, type NomeDaMiudeza } from './miudezas';
import { encher } from './relogios';
import { chaoDaSede, doQuintal } from './arrumacao';
import { PORTEIRA, montarSede, type SedeNoMapa } from './sede';

export type { Cerca, Terreno } from './cercas';

/** O que muda em volta do lote quando alguém compra terra. */
export interface Arredores {
  readonly preco: number | null;
  /** De quem é cada quadrado: é o que decide as cercas. */
  readonly terreno: Terreno;
  /** Para que lado do lote está a terra do jogador: é onde fica a placa. */
  readonly placa: Ponto;
  /** Só no lote (0, 0) ainda não inteiro: quais pedaços são do jogador e quanto custam os que estão à venda. */
  readonly quartos: { readonly donos: QuartosDoJogador; readonly precos: readonly (number | null)[] } | null;
}

export interface Contexto {
  readonly figuras: Figuras;
  readonly regras: Regras;
  readonly semente: number;
}

/** Cada quadrado tem lugares fixos. Mudar é trocar a textura, e não a lista: sai quase de graça. */
interface Lugar {
  /** O que está desenhado agora; `null` antes do primeiro desenho. */
  quadrado: Quadrado | null;
  /** Fase da planta e se está molhada, para saber se o desenho ficou velho. */
  aparencia: number;
  readonly chao: Sprite | null;
  readonly sombra: Sprite;
  /** O quadriculado leve da terra do jogador. */
  readonly marca: Sprite;
  /** Mato ou planta. */
  readonly corpo: Sprite;
  /** `null` se nunca houve tralha aqui desde que o lote foi desenhado. */
  tralha: Sprite | null;
  sombraDaTralha: Sprite | null;
  /** A terra adubada escurece; `null` se nunca houve adubo aqui desde que o lote foi desenhado. */
  adubo: Sprite | null;
}

/**
 * Parte do campo seco que recebe desenho. O resto é a cor de fundo do mapa, que é a mesma: dá áreas de
 * descanso, e metade das figuras a menos nos lotes abandonados, que são a maioria na tela.
 */
const PARTE_DO_SECO = 0.5;
/** Mato de terra sem dono é mais alto. */
const CRESCIDO = 1.12;
const S = { variacao: 201, lugar: 202, seco: 203 } as const;
/** Quanto aparece o que não é do jogador. */
const APAGADO = 0.62;
/** Onde a porteira da sede já tem mourão. */
const PORTOES: readonly Ponto[] = [-1, 1].map((d) => ({ x: LOTE_DA_SEDE.x * LADO_DO_LOTE + PORTEIRA.x, y: LOTE_DA_SEDE.y * LADO_DO_LOTE + PORTEIRA.y + d }));

/** Do fundo para a frente. */
const ORDEM = Array.from({ length: QUADRADOS_NO_LOTE }, (_, i) => i).sort((a, b) => profundidade(a) - profundidade(b));
function profundidade(indice: number): number {
  return (indice % LADO_DO_LOTE) + Math.floor(indice / LADO_DO_LOTE);
}

/**
 * Um lote desenhado, em três camadas que o mapa empilha: chão, sombras e coisas. Dentro das coisas, a
 * ordem é do fundo para a frente; e como cada lote inteiro também vem na ordem, uma planta alta
 * sempre cobre quem está atrás dela, mesmo do outro lado da divisa.
 */
export class LoteNoMapa {
  readonly chave: ChaveLote;
  readonly canto: Ponto;
  readonly chao = new Container({ isRenderGroup: true });
  readonly sombras = new Container({ isRenderGroup: true });
  readonly coisas = new Container({ isRenderGroup: true });
  /** Os avisos que balançam por cima do mapa: pronto para colher e, na sede, ovo e conserto. */
  readonly alerta = new Container();
  /** O brilho curto dos avisos de colheita: acende e apaga o grupo de uma vez. */
  readonly brilhos = new Container();
  /** Um anel por grupo de canteiros iguais, crescendo. */
  readonly relogios = new Container();
  #grupos: { plantadaEm: number; prontaEm: number; anel: Sprite }[] = [];
  #prontos = '';
  #zoom = 1;
  /** O aviso de colher de cada mancha, pelo quadrado onde está. */
  #avisos = new Map<number, Sprite>();
  /** Mudou algo que pode mover os avisos: quem desenha chama `avisar`. */
  avisosVelhos = false;
  readonly sede: SedeNoMapa | null;
  lote: Lote;
  /** Se há planta crescendo: só estes lotes precisam ser olhados de tempo em tempo. */
  temPlanta = false;
  #lugares: (Lugar | null)[] = [];
  #placas: Container[] = [];
  /** O desenho de cada placa e o que ela cobra. */
  readonly precos: { figura: Sprite; preco: number }[] = [];
  #fundos: readonly { fundo: number; coisa: Container }[] = [];
  /** Cercas e placas, por lugar do mundo: comprar terra mostra quais saem e quais entram. */
  readonly marcos = new Map<string, { coisa: Container; placa: boolean }>();

  constructor(
    private readonly ctx: Contexto,
    lote: Lote,
    readonly arredores: Arredores,
    agora: TempoDeJogo,
  ) {
    this.lote = lote;
    this.chave = chaveDoLote(lote);
    this.canto = cantoDoLote(lote);
    const naOrdem: { fundo: number; coisa: Container }[] = [];
    const por = (fundo: number, coisa: Container) => naOrdem.push({ fundo, coisa });

    const eSede = mesmoLugar(lote, LOTE_DA_SEDE);
    for (const indice of ORDEM) this.#lugares[indice] = this.#criarLugar(indice, por);
    // Por cima de todo o chão, senão o quadrado vizinho come a linha.
    for (const indice of ORDEM) {
      const lugar = this.#lugares[indice];
      if (lugar) this.chao.addChild(lugar.marca);
    }
    this.#cercar(por);
    if (arredores.preco !== null) this.#placas.push(this.#criarPlaca(arredores.preco, arredores.placa, por));
    this.#dividir(por);
    this.alerta.addChild(this.brilhos);
    this.brilhos.visible = false;
    this.sede = eSede ? montarSede(ctx.figuras, this.sombras, por, this.alerta, this.relogios) : null;

    naOrdem.sort((a, b) => a.fundo - b.fundo);
    for (const { coisa } of naOrdem) this.coisas.addChild(coisa);
    this.#fundos = naOrdem;
    if (this.sede) {
      // Na sede as galinhas andam: a ordem de desenho tem de acompanhar.
      this.coisas.sortableChildren = true;
      for (const { fundo, coisa } of naOrdem) coisa.zIndex = fundo;
    }
    this.atualizar(lote, agora);
  }

  /** Põe quem anda pelo lote na altura certa: atrás do que está mais à frente. `fundo` é x + y dentro do lote. */
  encaixar(coisa: Container, fundo: number): void {
    if (this.coisas.sortableChildren) {
      coisa.zIndex = fundo; // na sede a ordem já se acerta sozinha
      if (coisa.parent !== this.coisas) this.coisas.addChild(coisa);
      return;
    }
    const antes = this.#fundos.find((f) => f.fundo > fundo && f.coisa.parent === this.coisas);
    if (coisa.parent === this.coisas) {
      const eu = this.coisas.getChildIndex(coisa);
      const ele = antes ? this.coisas.getChildIndex(antes.coisa) : this.coisas.children.length;
      const certo = eu < ele ? ele - 1 : ele;
      // Mudar de lugar na lista refaz o desenho do lote: só quando a ordem muda de verdade.
      if (certo !== eu) this.coisas.setChildIndex(coisa, certo);
    } else if (antes) this.coisas.addChildAt(coisa, this.coisas.getChildIndex(antes.coisa));
    else this.coisas.addChild(coisa);
  }

  /** Troca só o que mudou. Devolve se trocou alguma coisa. */
  atualizar(lote: Lote, agora: TempoDeJogo): boolean {
    this.lote = lote;
    this.temPlanta = false;
    let mudou = false;
    for (let i = 0; i < QUADRADOS_NO_LOTE; i++) {
      const lugar = this.#lugares[i];
      if (!lugar) continue;
      const quadrado = lote.quadrados[i]!;
      const { planta } = quadrado;
      if (planta) this.temPlanta = true;
      // O adubo conta só quando o desenho dele já chegou: aí o quadrado se veste de novo.
      const aparencia =
        (planta ? this.ctx.regras.faseDaPlanta(planta, agora) + (this.ctx.regras.estaMolhada(planta, agora) ? 10 : 0) : 0) +
        (quadrado.adubo && this.ctx.figuras.enfeite('terra/adubado') ? 100 : 0);
      if (lugar.quadrado === quadrado && lugar.aparencia === aparencia) continue;
      lugar.quadrado = quadrado;
      lugar.aparencia = aparencia;
      this.#vestir(lugar, i, quadrado);
      mudou = true;
    }
    if (mudou) {
      this.avisosVelhos = true;
      this.#brilhar();
      this.#agrupar(agora);
    }
    return mudou;
  }

  /** Vizinhos da mesma cultura, que ficam prontos quase juntos, dividem um anel (ou um por quarto). */
  #agrupar(agora: TempoDeJogo): void {
    for (const velho of this.relogios.removeChildren()) velho.destroy();
    this.#grupos = [];
    const planta = (i: number) => this.#lugares[i]!.quadrado!.planta!;
    const prontaEm = (i: number) => this.ctx.regras.prontaEm(planta(i));
    const crescendo = this.#lugares.flatMap((l, i) => (l?.quadrado?.planta && prontaEm(i) > agora ? [i] : []));
    const iguais = (a: number, b: number) => planta(a).cultura === planta(b).cultura && Math.abs(prontaEm(a) - prontaEm(b)) <= 5000;
    for (const juntos of manchas(crescendo, iguais).flatMap(repartir)) {
      const meio = lugarDoAviso(juntos, [])!;
      const p = paraMundo(meioDoIndice(meio));
      const anel = sprite(this.#vazio, { x: p.x, y: p.y - 34 });
      this.relogios.addChild(anel);
      this.#grupos.push({ plantadaEm: planta(juntos[0]!).plantadaEm, prontaEm: prontaEm(juntos[0]!), anel });
    }
    this.medir(agora);
  }

  /** Enche os anéis. Devolve se o desenho mudou. */
  medir(agora: TempoDeJogo): boolean {
    let mudou = false;
    for (const { plantadaEm, prontaEm, anel } of this.#grupos) {
      mudou = encher(this.ctx.figuras, anel, agora < prontaEm ? (agora - plantadaEm) / (prontaEm - plantadaEm) : null) || mudou;
    }
    return mudou;
  }

  get avisando(): boolean {
    return this.alerta.children.some((c) => c.visible && c !== this.brilhos);
  }

  get #prontas(): number[] {
    return this.#lugares.flatMap((l, i) => (l?.quadrado?.planta && l.aparencia % 10 === 3 ? [i] : []));
  }

  /** Um brilho por canto de 2 x 2 com planta pronta: de perto é a própria planta que mostra. */
  #brilhar(): void {
    const meios = new Map<string, Ponto>();
    for (const i of this.#prontas) {
      const [x, y] = [Math.floor((i % LADO_DO_LOTE) / 2) * 2 + 1, Math.floor(i / LADO_DO_LOTE / 2) * 2 + 1];
      meios.set(`${x},${y}`, { x, y });
    }
    const chave = [...meios.keys()].join(';');
    if (chave === this.#prontos) return;
    this.#prontos = chave;
    for (const velho of this.brilhos.removeChildren()) velho.destroy();
    for (const meio of meios.values()) {
      const p = paraMundo(meio);
      this.brilhos.addChild(sprite(this.ctx.figuras.miudeza('faisca'), { x: p.x + 24, y: p.y - 86 }));
    }
  }

  /** As placas e, na sede, a casa e o galinheiro: o que o aviso não pode cobrir. No desenho do lote. */
  obstaculos(): Rectangle[] {
    const lista = this.precos.map(({ figura }) => {
      const placa = figura.parent!;
      return caixa(figura, placa.position, placa.scale.x);
    });
    if (this.sede) for (const qual of ['casa', 'galinheiro'] as const) lista.push(caixa(this.sede.construcao(qual).corpo));
    return lista;
  }

  /** Põe um aviso por mancha de plantas prontas, fora dos `obstaculos` (no desenho deste lote). */
  avisar(obstaculos: readonly Rectangle[]): void {
    this.avisosVelhos = false;
    const prontas = this.#prontas;
    const peca = this.ctx.figuras.miudeza('colher');
    // De longe cresce, para continuar à vista.
    const tamanho = Math.min(2.2, Math.max(1, 0.55 / this.#zoom));
    const [largura, altura] = [peca.textura.width * peca.escala * tamanho, peca.textura.height * peca.escala * tamanho];
    const lugar = (i: number) => {
      const p = paraMundo(meioDoIndice(i));
      return { x: p.x, y: p.y - 34 };
    };
    const livre = (i: number) => {
      const { x, y } = lugar(i);
      const aviso = new Rectangle(x - peca.ax * largura, y - peca.ay * altura - 8, largura, altura + 8);
      return !obstaculos.some((o) => o.intersects(aviso));
    };
    const grupos = !prontas.length ? [] : this.#zoom < ZOOM_DE_LONGE ? [prontas] : manchas(prontas).flatMap(repartir);
    const novos = new Map<number, Sprite>();
    for (const grupo of grupos) {
      const i = lugarDoAviso(grupo, this.#avisos.keys(), livre, prontas);
      if (i === null || novos.has(i)) continue;
      let aviso = this.#avisos.get(i);
      if (!aviso) {
        aviso = sprite(peca, lugar(i));
        aviso.label = 'pronto';
        this.alerta.addChild(aviso);
      }
      aviso.scale.set(peca.escala * tamanho);
      novos.set(i, aviso);
    }
    for (const [i, velho] of this.#avisos) if (!novos.has(i)) velho.destroy();
    this.#avisos = novos;
  }

  /** Plantas ao vento, para figura `animada`. Troca só o quadro: tamanho e inclinação são dos efeitos. */
  ventar(ms: number): boolean {
    let mudou = false;
    if (!this.temPlanta) return mudou;
    this.#lugares.forEach((lugar, i) => {
      const planta = lugar?.quadrado?.planta;
      if (!lugar || !planta) return;
      const peca = this.#planta(planta.cultura, lugar.aparencia, i, ms);
      if (lugar.corpo.texture === peca.textura) return;
      trocarQuadro(lugar.corpo, peca);
      if (peca.sombra) trocarQuadro(lugar.sombra, peca.sombra);
      mudou = true;
    });
    return mudou;
  }

  /** O que está de pé no quadrado agora, para os efeitos. */
  noQuadrado(indice: number): { chao: Sprite | null; corpo: Sprite; tralha: Sprite | null; vazio: boolean } | null {
    const lugar = this.#lugares[indice];
    if (!lugar) return null;
    const { quadrado } = lugar;
    return { ...lugar, vazio: quadrado?.chao !== 'mato' && !quadrado?.planta };
  }

  /** De longe a placa cresce, para o preço continuar legível. */
  ajustarPlaca(zoom: number): void {
    this.#zoom = zoom;
    this.avisosVelhos = true;
    // As dos pedaços são vizinhas: crescem menos, para não se cobrirem.
    const maior = this.arredores.quartos ? 1.5 : 2.6;
    for (const placa of this.#placas) placa.scale.set(Math.min(maior, Math.max(1, 0.5 / zoom)));
  }

  destruir(): void {
    for (const camada of [this.chao, this.sombras, this.coisas, this.alerta, this.relogios]) camada?.destroy({ children: true });
  }

  #sorte(assunto: number, indice: number, vez = 0): number {
    const q = quadradoDoIndice(this.lote, indice);
    return sortear(this.ctx.semente, assunto, q.x, q.y, vez);
  }

  #criarLugar(indice: number, por: (fundo: number, coisa: Container) => void): Lugar | null {
    const quadrado = this.lote.quadrados[indice]!;
    const [coluna, linha] = [indice % LADO_DO_LOTE, Math.floor(indice / LADO_DO_LOTE)];
    const meio = paraMundo({ x: coluna + 0.5, y: linha + 0.5 });
    const fundo = coluna + linha + 1;

    const onde = quadradoDoIndice(this.lote, indice);
    const naEstrada = eEstrada(onde);
    const daCasa = noQuintalDaCasa(onde);
    const chao = daCasa || naEstrada || this.lote.dono || quadrado.chao !== 'mato' || this.#temSeco(indice) ? sprite(this.#vazio, meio) : null;
    if (chao) this.chao.addChild(chao);
    if (daCasa) {
      // O quintal não é terra de plantar, nem no pedaço que fica nos lotes vizinhos: tem cor e desenho próprios.
      const nome = chaoDaSede(...doQuintal(onde));
      const variacao = this.#sorte(S.variacao, indice);
      vestir(chao!, nome === 'terra/limpo' ? this.ctx.figuras.miudeza(variacao < 0.5 ? 'quintal1' : 'quintal2') : this.ctx.figuras.peca(nome, { variacao }));
      return null;
    }
    // Estrada de verdade: sem mato, sem tralha, e nada se põe nela.
    if (naEstrada) {
      vestir(chao!, this.ctx.figuras.peca('terra/estradaX', { variacao: this.#sorte(S.variacao, indice) }));
      return null;
    }

    const sombra = sprite(this.#vazio, meio);
    const corpo = sprite(this.#vazio, meio);
    this.sombras.addChild(sombra);
    por(fundo, corpo);
    return { quadrado: null, aparencia: -1, chao, marca: sprite(this.#vazio, meio), sombra, corpo, tralha: null, sombraDaTralha: null, adubo: null };
  }

  /** Some ao limpar, e volta ao desfazer: mesmo num lote que foi desenhado já limpo. */
  #porTralha(lugar: Lugar, indice: number, { tralha }: Quadrado, meio: Ponto): void {
    if (!tralha) {
      if (lugar.tralha) vestir(lugar.tralha, this.#vazio);
      if (lugar.sombraDaTralha) vestir(lugar.sombraDaTralha, this.#vazio);
      return;
    }
    const peca = this.ctx.figuras.peca(`tralha/${tralha.tipo}`, { variacao: this.#sorte(S.variacao, indice) });
    if (!lugar.tralha) {
      // Largada, e não arrumada em fila.
      const largada = { x: meio.x + (this.#sorte(S.lugar, indice, 2) - 0.5) * 30, y: meio.y + (this.#sorte(S.lugar, indice, 3) - 0.5) * 15 };
      lugar.tralha = sprite(this.#vazio, largada);
      lugar.sombraDaTralha = sprite(this.#vazio, largada);
      this.coisas.addChildAt(lugar.tralha, this.coisas.getChildIndex(lugar.corpo) + 1); // na frente do mato dela
      this.sombras.addChild(lugar.sombraDaTralha);
    }
    vestir(lugar.tralha, peca);
    vestir(lugar.sombraDaTralha!, peca.sombra ?? this.#vazio);
  }

  get #vazio(): Peca {
    return this.ctx.figuras.miudeza('vazio');
  }

  #temSeco(indice: number): boolean {
    return this.#sorte(S.seco, indice) < PARTE_DO_SECO;
  }

  #chaoDe({ chao, planta }: Quadrado, aparencia: number, indice: number): Peca {
    const { figuras } = this.ctx;
    const variacao = this.#sorte(S.variacao, indice);
    if (chao === 'mato') return this.#temSeco(indice) ? figuras.peca('terra/seco', { variacao }) : this.#vazio;
    if (chao === 'preparado' && planta && aparencia % 100 >= 10) return figuras.peca('terra/molhado', { variacao });
    return figuras.peca(`terra/${chao}`, { variacao });
  }

  #vestir(lugar: Lugar, indice: number, quadrado: Quadrado): void {
    const { figuras } = this.ctx;
    const { aparencia, chao, corpo, sombra } = lugar;
    const [coluna, linha] = [indice % LADO_DO_LOTE, Math.floor(indice / LADO_DO_LOTE)];
    const meio = paraMundo({ x: coluna + 0.5, y: linha + 0.5 });
    if (chao) vestir(chao, this.#chaoDe(quadrado, aparencia, indice));
    const meu = this.#meu(coluna, linha);
    vestir(lugar.marca, meu && quadrado.chao !== 'preparado' ? this.ctx.figuras.miudeza('meu') : this.#vazio);
    // O que não é dele fica mais apagado.
    const forca = meu ? 1 : APAGADO;
    corpo.alpha = sombra.alpha = forca;
    if (chao) chao.alpha = forca;

    let peca: PecaComSombra | null = null;
    let tamanho = 1;
    corpo.position.copyFrom(meio);
    if (quadrado.chao === 'mato') {
      const altura = alturaDoMato(this.ctx.semente, quadradoDoIndice(this.lote, indice));
      const folga = meu ? 0 : 0.18;
      // Debaixo da tralha o mato é baixo, para ela aparecer.
      // Na beira da estrada também, senão o mato alto entra nela.
      const naBeira = eEstrada(quadradoDoIndice(this.lote, indice + (linha === 8 ? LADO_DO_LOTE : linha === 11 ? -LADO_DO_LOTE : 0)));
      const baixo = this.#pertoDaPlaca(coluna, linha) ? 0.2 : naBeira ? 0.15 : quadrado.tralha ? 0.45 : null;
      const variacao = Math.min(0.999, baixo === null ? altura + folga : altura * baixo);
      peca = figuras.peca('terra/mato', { variacao });
      tamanho = meu ? 1 : CRESCIDO;
      corpo.position.x += (this.#sorte(S.lugar, indice, 0) - 0.5) * 22;
      corpo.position.y += (this.#sorte(S.lugar, indice, 1) - 0.5) * 11;
    } else if (quadrado.planta) {
      peca = this.#planta(quadrado.planta.cultura, aparencia, indice, 0);
    }
    corpo.skew.set(0);
    vestir(corpo, peca ?? this.#vazio, tamanho);
    sombra.position.copyFrom(corpo.position);
    vestir(sombra, peca?.sombra ?? this.#vazio, tamanho);

    this.#porTralha(lugar, indice, quadrado, meio);
    const adubado = chao && quadrado.adubo ? figuras.enfeite('terra/adubado') : null;
    if (adubado) {
      if (!lugar.adubo) this.chao.addChildAt((lugar.adubo = sprite(this.#vazio, meio)), this.chao.getChildIndex(chao!) + 1);
      vestir(lugar.adubo, adubado);
    } else if (lugar.adubo) vestir(lugar.adubo, this.#vazio);
    if (lugar.tralha) lugar.tralha.alpha = forca;
  }

  /** Em volta da placa, e na frente dela, o mato é baixo: o preço tem de se ler. */
  #pertoDaPlaca(coluna: number, linha: number): boolean {
    const { preco, placa, quartos } = this.arredores;
    const placas = preco === null ? [] : [placa];
    if (quartos) for (const q of QUARTOS) if (quartos.precos[q] !== null) placas.push(meioDoQuarto(q));
    return placas.some((p) => {
      const [dx, dy] = [coluna + 0.5 - p.x, linha + 0.5 - p.y];
      return Math.abs(dx - dy) < 2.2 && dx + dy > -1 && dx + dy < 3.2;
    });
  }

  #meu(coluna: number, linha: number): boolean {
    const { quartos } = this.arredores;
    return this.lote.dono && (!quartos || quartos.donos[(coluna < LADO_DO_QUARTO ? 0 : 1) + (linha < LADO_DO_QUARTO ? 0 : 2)]!);
  }

  /** A placa de cada pedaço à venda. A cerca entre os pedaços sai junto com as outras. */
  #dividir(por: (fundo: number, coisa: Container) => void): void {
    const { quartos } = this.arredores;
    if (!quartos) return;
    for (const q of QUARTOS) {
      const preco = quartos.precos[q]!;
      if (preco !== null) this.#placas.push(this.#criarPlaca(preco, meioDoQuarto(q), por));
    }
  }

  #peca(lado: Lado, cerca: Cerca, k: number): PecaComSombra {
    const variacao = this.#sorte(S.variacao, lado === 'X' ? k : k * LADO_DO_LOTE, 7);
    return this.ctx.figuras.peca(`cenario/cerca${cerca === 'nova' ? 'Nova' : ''}${lado}`, { variacao });
  }

  #marco(nome: string, p: Ponto, coisa: Container, por: (fundo: number, coisa: Container) => void): void {
    this.marcos.set(`${nome}:${this.lote.x * LADO_DO_LOTE + p.x}:${this.lote.y * LADO_DO_LOTE + p.y}`, { coisa, placa: false });
    por(p.x + p.y, coisa);
  }

  #planta(cultura: IdCultura, aparencia: number, indice: number, ms: number): PecaComSombra {
    const fase = (aparencia % 10) as FaseDaPlanta;
    const variacao = this.#sorte(S.variacao, indice);
    // Cada pé no seu tempo, senão a horta inteira balança junto.
    const pedido = { variacao, ms: ms + variacao * 10_000 };
    // O café está na folha das fábricas, que baixa depois: até lá, a cana guarda o lugar.
    if (cultura === 'cafe') return this.ctx.figuras.enfeite(`planta/cafe/${fase}`, pedido) ?? this.ctx.figuras.peca(`planta/cana/${fase}`, pedido);
    return this.ctx.figuras.peca(`planta/${cultura}/${fase}`, pedido);
  }

  /** Só as beiras do lote e o meio dele, onde os pedaços se encontram, podem ter cerca. */
  #cercar(por: (fundo: number, coisa: Container) => void): void {
    const { terreno } = this.arredores;
    const [ox, oy] = [this.lote.x * LADO_DO_LOTE, this.lote.y * LADO_DO_LOTE];
    const linhas = [0, LADO_DO_QUARTO];
    for (let k = 0; k < LADO_DO_LOTE; k++) {
      for (const m of linhas) {
        for (const [lado, p] of [['X', { x: k, y: m }], ['Y', { x: m, y: k }]] as const) {
          const cerca = cercaNaBorda(terreno, lado, ox + p.x, oy + p.y);
          if (!cerca) continue;
          const meio = lado === 'X' ? { x: p.x + 0.5, y: p.y } : { x: p.x, y: p.y + 0.5 };
          const peca = this.#peca(lado, cerca, k);
          this.#marco(`${cerca}${lado}`, meio, sprite(peca, paraMundo(meio)), por);
          if (peca.sombra) this.sombras.addChild(sprite(peca.sombra, paraMundo(meio)));
        }
      }
    }
    for (let y = 0; y < LADO_DO_LOTE; y++) {
      for (let x = 0; x < LADO_DO_LOTE; x++) {
        if (!linhas.includes(x) && !linhas.includes(y)) continue;
        // A porteira já tem os seus dois mourões.
        if (PORTOES.some((p) => p.x === ox + x && p.y === oy + y)) continue;
        const falta = mouraoQueFalta(terreno, ox + x, oy + y);
        if (falta) this.#marco(`${falta.cerca}M`, { x, y }, sprite(mourao(this.#peca(falta.lado, falta.cerca, 0), falta.lado), paraMundo({ x, y })), por);
      }
    }
  }

  #criarPlaca(preco: number, lugar: Ponto, por: (fundo: number, coisa: Container) => void): Container {
    const { figuras } = this.ctx;
    const peca = figuras.peca('cenario/placa');
    const placa = new Container({ position: paraMundo(lugar) });
    const tabua = sprite(peca, { x: 0, y: 0 });
    placa.addChild(tabua);
    this.precos.push({ figura: tabua, preco });

    const conta = new Container({ position: { x: 1, y: -62 } });
    let x = 34;
    const letras: Sprite[] = [sprite(figuras.miudeza('moeda'), { x: 14, y: -5 })];
    for (const letra of precoCurto(preco)) {
      const avanco = LARGURAS[letra] ?? 17;
      if (letra !== ' ') letras.push(sprite(figuras.miudeza(`letra/${letra}` as NomeDaMiudeza), { x: x + avanco / 2, y: 5 }));
      x += avanco;
    }
    const cabe = Math.min(1, 112 / x);
    conta.scale.set(cabe);
    for (const l of letras) l.x -= x / 2;
    conta.addChild(...letras);
    placa.addChild(conta);
    this.marcos.set(`placa:${this.lote.x * LADO_DO_LOTE + lugar.x}:${this.lote.y * LADO_DO_LOTE + lugar.y}`, { coisa: placa, placa: true });
    por(lugar.x + lugar.y, placa);
    if (peca.sombra) this.sombras.addChild(sprite(peca.sombra, paraMundo(lugar)));
    return placa;
  }
}

const meioDoIndice = (i: number): Ponto => ({ x: (i % LADO_DO_LOTE) + 0.5, y: Math.floor(i / LADO_DO_LOTE) + 0.5 });

/** O retângulo que a figura ocupa, contando que ela esteja dentro de algo em `em`, ampliado `vezes`. */
function caixa(s: Sprite, em: Ponto = { x: 0, y: 0 }, vezes = 1): Rectangle {
  const [largura, altura] = [s.texture.width * Math.abs(s.scale.x) * vezes, s.texture.height * Math.abs(s.scale.y) * vezes];
  return new Rectangle(em.x + s.x * vezes - s.anchor.x * largura, em.y + s.y * vezes - s.anchor.y * altura, largura, altura);
}

const meioDoQuarto = (q: (typeof QUARTOS)[number]): Ponto => {
  const canto = cantoDoQuarto(q);
  return { x: canto.x + LADO_DO_QUARTO / 2, y: canto.y + LADO_DO_QUARTO / 2 };
};

const mouroes = new WeakMap<Texture, Peca>();

/** Só o mourão do começo do tramo, recortado dele, com o apoio no pé. */
export function mourao(tramo: Peca, lado: Lado): Peca {
  let peca = mouroes.get(tramo.textura);
  if (!peca) {
    const { frame, source } = tramo.textura;
    // Do apoio (meio do tramo) até o pé do mourão, em pixels da folha.
    const [dx, dy] = [(lado === 'X' ? -32 : 32) / tramo.escala, -16 / tramo.escala];
    const largura = Math.min(frame.width, 16 / tramo.escala);
    const pe = tramo.ax * frame.width + dx;
    const esquerda = Math.min(frame.width - largura, Math.max(0, pe - largura / 2));
    peca = {
      textura: new Texture({ source, frame: new Rectangle(frame.x + esquerda, frame.y, largura, frame.height) }),
      ax: (pe - esquerda) / largura,
      ay: (tramo.ay * frame.height + dy) / frame.height,
      escala: tramo.escala,
    };
    mouroes.set(tramo.textura, peca);
  }
  return peca;
}

const LARGURAS: Readonly<Record<string, number>> = { '.': 9, ',': 9, ' ': 8, i: 9, l: 9, m: 26, r: 13, t: 12 };

export function vestir(alvo: Sprite, peca: Peca, tamanho = 1): void {
  alvo.texture = peca.textura as Texture;
  alvo.anchor.set(peca.ax, peca.ay);
  alvo.scale.set(peca.escala * tamanho);
}

function trocarQuadro(alvo: Sprite, peca: Peca): void {
  alvo.texture = peca.textura;
  alvo.anchor.set(peca.ax, peca.ay);
}

export function sprite(peca: Peca, em: Ponto, tamanho = 1): Sprite {
  const novo = new Sprite();
  vestir(novo, peca, tamanho);
  novo.position.set(em.x, em.y);
  return novo;
}

/** Nos lotes que já têm um pedaço no quintal da casa, a placa fica no que está à venda, encostada na cerca dele. */
const NA_BEIRA_DO_QUINTAL: Readonly<Record<ChaveLote, Ponto>> = { '0,-2': { x: 6, y: 5.3 }, '1,-1': { x: 7.2, y: 5 }, '1,-2': { x: 7.2, y: 5.4 } };

/** Onde fica a placa: junto da divisa com a terra do jogador, um passo para dentro. */
export function lugarDaPlaca(lote: EnderecoLote, ehMeu: (lote: EnderecoLote) => boolean): Ponto {
  const m = LADO_DO_LOTE / 2;
  const encostada = NA_BEIRA_DO_QUINTAL[chaveDoLote(lote)];
  if (encostada) return encostada;
  if (ehMeu({ x: lote.x, y: lote.y + 1 })) return { x: m, y: LADO_DO_LOTE - 0.7 };
  if (ehMeu({ x: lote.x + 1, y: lote.y })) return { x: LADO_DO_LOTE - 0.7, y: m };
  if (ehMeu({ x: lote.x, y: lote.y - 1 })) return { x: m, y: 0.9 };
  return { x: 0.9, y: m };
}
