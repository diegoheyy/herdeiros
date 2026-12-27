import { Container, Sprite } from 'pixi.js';
import type { IdFerramenta, PecaNoCesto, Ponto } from '../contratos';
import type { Figuras, Peca } from '../mundo/figuras';
import { vestir } from '../mundo/lote-no-mapa';
import { Ritmo, falta, perseguir } from './movimento';
import { GOLPE, LUVA } from './suavidade';

/**
 * A LUVA
 *
 * Tamanho fixo na tela, qualquer que seja o zoom. O apoio da figura é o dedo do jogador, e a luva está
 * desenhada acima dele, para não ser tapada. Com ferramenta, fica na tela o tempo todo, parada onde o
 * dedo a deixou. Com a mão livre, só aparece enquanto segura o mapa.
 *
 * O desenho chega um pouco depois do dedo e inclina para o lado em que vai: é só o desenho. O trabalho
 * acontece no dedo, e quem quiser saber onde ele está pergunta ao gesto, e não aqui.
 */

/** Quanto a luva sai do lugar no golpe, por ferramenta. `v` vai de 0 a 1 e volta. */
const GOLPES: Record<IdFerramenta, (v: number, lado: number, pulso: Ponto) => { x: number; y: number; giro: number }> = {
  livre: () => ({ x: 0, y: 0, giro: 0 }),
  // A foice: arco largo, que gira em volta da mão e vai e volta de um lado ao outro.
  foice: (v, lado, { x: mx, y: my }) => {
    const giro = -0.62 * v * lado;
    const [cos, sen] = [Math.cos(giro), Math.sin(giro)];
    return { x: mx - (mx * cos - my * sen) + 24 * v * lado, y: my - (mx * sen + my * cos) + 5 * v, giro };
  },
  enxada: (v) => ({ x: 3 * v, y: -12 * v, giro: 0.32 * v }),
  semente: (v) => ({ x: 0, y: 7 * v, giro: -0.06 * v }),
  regador: (v) => ({ x: 0, y: -4 * v, giro: -0.16 * v }),
  cesto: (v) => ({ x: 0, y: 6 * v, giro: 0.05 * v }),
};

const FESTA_MS = 1200;

export class Luva {
  readonly corpo = new Container({ visible: false });
  /** A mão com o que segura: um desenho só, ou o cesto em camadas. O golpe gira tudo junto. */
  #figura = new Container();
  #noCesto: readonly PecaNoCesto[] = [];
  #ferramenta: IdFerramenta = 'livre';
  #tamanho = 1;
  #pulso: Ponto = { x: 0, y: 0 };
  #estreou = false;
  /** Comprou uma ferramenta melhor: ela cresce na luva, com um brilho, e depois volta o que estava. */
  #festa: { inicio: number; ferramenta: IdFerramenta; lugar: Ponto; visivel: boolean } | null = null;
  #brilho: Sprite;
  readonly #ritmo = new Ritmo(GOLPE);
  /** Onde o dedo está, e onde estava no quadro anterior. */
  #dedo: Ponto = { x: 0, y: 0 };
  #dedoAntes: Ponto = { x: 0, y: 0 };
  #inclinacao = 0;
  #quadro = 0;

  constructor(
    private readonly figuras: Figuras,
    private readonly calmo: () => boolean,
    private readonly agora: () => number,
  ) {
    this.#brilho = new Sprite();
    this.#brilho.visible = false;
    this.corpo.addChild(this.#brilho, this.#figura);
    this.#vestir();
  }

  get lugar(): Ponto {
    return this.corpo.position;
  }

  /** Para que lado vai o golpe de agora, ou o próximo se ela está parada: -1 é a esquerda. */
  get lado(): 1 | -1 {
    return this.#ritmo.ladoDoProximo;
  }

  /** Ainda se mexe: falta chegar ao dedo, endireitar ou acabar o golpe. */
  get ativa(): boolean {
    const { x, y } = this.corpo.position;
    return this.#festa !== null || this.#ritmo.ativo || this.#inclinacao !== 0 || x !== this.#dedo.x || y !== this.#dedo.y;
  }

  festejar(ferramenta: IdFerramenta, em: Ponto): void {
    if (this.calmo()) return;
    this.#acabarFesta();
    this.#festa = { inicio: this.agora(), ferramenta: this.#ferramenta, lugar: { x: this.corpo.x, y: this.corpo.y }, visivel: this.corpo.visible };
    this.#ferramenta = ferramenta;
    this.#ritmo.parar();
    this.#pousar(em);
    this.corpo.visible = true;
    vestir(this.#brilho, this.figuras.miudeza('brilho'));
    this.#brilho.position.set(0, -60 * this.#tamanho);
    this.#brilho.visible = true;
    this.#vestir();
  }

  #acabarFesta(): void {
    const festa = this.#festa;
    if (!festa) return;
    this.#festa = null;
    this.#brilho.visible = false;
    this.#figura.scale.set(1);
    this.#ferramenta = festa.ferramenta;
    this.#pousar(festa.lugar);
    this.corpo.visible = festa.visivel;
    this.#vestir();
  }

  segurar(ferramenta: IdFerramenta): void {
    this.#acabarFesta();
    this.#ferramenta = ferramenta;
    this.#ritmo.parar();
    this.#vestir();
    this.corpo.visible = ferramenta !== 'livre';
  }

  /** O que se vê dentro do cesto. */
  encher(pecas: readonly PecaNoCesto[]): void {
    if (JSON.stringify(pecas) === JSON.stringify(this.#noCesto)) return;
    this.#noCesto = pecas;
    if (this.#ferramenta === 'cesto') this.#vestir();
  }

  /** Menor no celular, para não cobrir a horta. Antes do primeiro toque, espera à direita. */
  ajustar(largura: number, altura: number): void {
    this.#tamanho = Math.min(largura, altura) < 600 ? 0.8 : 1;
    if (!this.#estreou) this.#pousar({ x: largura * 0.62, y: altura * 0.56 });
    this.#vestir();
  }

  apontar(p: Ponto): void {
    this.#acabarFesta();
    // Parada, o relógio dela também parou: o tempo conta a partir de agora.
    if (!this.ativa) this.#quadro = this.agora();
    this.#estreou = true;
    if (!this.corpo.visible) this.#pousar(p); // aparece já no dedo
    this.#dedo = p;
    // A mão livre segura o chão: não pode escorregar em cima dele.
    if (this.calmo() || this.#ferramenta === 'livre') this.corpo.position.set(p.x, p.y);
    this.corpo.visible = true;
  }

  largar(): void {
    if (this.#ferramenta !== 'livre') return;
    this.corpo.visible = false;
    this.#pousar(this.#dedo);
  }

  /** Um golpe a cada quadrado feito. Em sequência, um emenda no outro. */
  bater(): void {
    if (this.calmo()) return;
    if (!this.ativa) this.#quadro = this.agora();
    this.#ritmo.bater(this.agora());
  }

  avancar(): void {
    const agora = this.agora();
    const ms = Math.max(0, agora - this.#quadro);
    this.#quadro = agora;
    this.#seguir(ms);
    const { altura, lado } = this.#ritmo.em(agora);
    const { x, y, giro } = GOLPES[this.#ferramenta](altura, lado, this.#pulso);
    this.#figura.position.set(x, y);
    this.#figura.rotation = giro + this.#inclinacao;
    if (this.#festa) this.#festejando((agora - this.#festa.inicio) / FESTA_MS);
  }

  #festejando(k: number): void {
    if (k >= 1) return this.#acabarFesta();
    const sobe = Math.sin(Math.PI * k);
    this.#figura.scale.set(1 + 0.6 * sobe);
    this.#brilho.scale.set(this.#tamanho * (1 + 5 * k));
    this.#brilho.alpha = 0.8 * sobe;
  }

  #seguir(ms: number): void {
    if (this.calmo()) return this.#pousar(this.#dedo);
    if (ms === 0) return;
    const { position } = this.corpo;
    const [de, ate] = [this.#dedoAntes, this.#dedo];
    this.#dedoAntes = ate;
    if (this.#ferramenta !== 'livre') {
      position.set(perseguir(position.x, de.x, ate.x, ms, LUVA.demora), perseguir(position.y, de.y, ate.y, ms, LUVA.demora));
      // Meio pixel não se vê: chegou.
      if (Math.hypot(position.x - ate.x, position.y - ate.y) < 0.3) position.set(ate.x, ate.y);
    }
    const lado = Math.max(-LUVA.inclinacaoMaxima, Math.min(LUVA.inclinacaoMaxima, ((ate.x - de.x) / ms) * LUVA.inclina));
    this.#inclinacao = lado + (this.#inclinacao - lado) * falta(ms, LUVA.demoraDaInclinacao);
    if (lado === 0 && Math.abs(this.#inclinacao) < 0.002) this.#inclinacao = 0;
  }

  /** Põe a luva ali, já parada. */
  #pousar(p: Ponto): void {
    this.corpo.position.set(p.x, p.y);
    this.#dedo = this.#dedoAntes = { x: p.x, y: p.y };
    this.#inclinacao = 0;
  }

  #camadas(): { peca: Peca; x: number; y: number; giro: number }[] {
    const no = (peca: Peca, x = 0, y = 0, giro = 0) => ({ peca, x, y, giro });
    const fundo = this.#ferramenta === 'cesto' && this.figuras.enfeite('mao/cestoFundo');
    const frente = fundo && this.figuras.enfeite('mao/cestoFrente');
    if (!fundo || !frente) return [no(this.figuras.mao(this.#ferramenta))];
    const colhido = this.#noCesto.flatMap(({ item, x, y, giro }) => {
      const peca = this.figuras.enfeite(`colheita/${item}`);
      return peca ? [no(peca, x, y, giro)] : [];
    });
    return [no(fundo), ...colhido, no(frente)];
  }

  #vestir(): void {
    const { x, y } = this.figuras.pulsoDaFoice;
    this.#pulso = { x: x * this.#tamanho, y: y * this.#tamanho };
    for (const velho of this.#figura.removeChildren()) velho.destroy();
    for (const { peca, x, y, giro } of this.#camadas()) {
      const desenho = new Sprite();
      vestir(desenho, peca, this.#tamanho);
      desenho.position.set(x * this.#tamanho, y * this.#tamanho);
      desenho.rotation = giro;
      this.#figura.addChild(desenho);
    }
    this.avancar();
  }
}
